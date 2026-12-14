import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { prepareUpstreamRelease } from "../../.github/release/import-upstream-release.mjs";

const repositories: string[] = [];

function git(cwd: string, ...args: string[]) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function write(cwd: string, path: string, contents: string) {
  mkdirSync(join(cwd, path, ".."), { recursive: true });
  writeFileSync(join(cwd, path), contents);
}

function commit(cwd: string, message: string) {
  git(cwd, "add", ".");
  git(cwd, "commit", "-m", message);
}

function overlayFiles(cwd: string, marker: string, patched = false) {
  write(cwd, "src/env.ts", `export const SB_VERSION = "4.0.${marker}";\n`);
  write(cwd, "src/example.ts", `export const marker = "${marker}";\n`);
  write(cwd, "AI_Instructions/CHATGPT_INSTRUCTIONS.md", `Tags: personal, ${patched ? "chatgpt" : "claude"}-response + topic. Source: chatgpt.\n`);
  write(cwd, "public/index.html", `    <script src="js/auth.js"></script>${patched ? '\n    <script src="js/dashboard-entry-deep-link.js"></script>' : ""}\n`);
  write(cwd, "docs/dashboard-architecture.md", [
    `| Shell | \`js/auth.js\`, \`js/${patched ? "dashboard-entry-deep-link.js\`, \`js/" : ""}download-app.js\` | ${marker} |`,
    `auth.js ${patched ? "→ dashboard-entry-deep-link.js " : ""}→ download-app.js`,
    "| Auth connect / showApp | `js/auth.js` |",
    ...(patched ? ["| Dashboard memory deep links | `js/dashboard-entry-deep-link.js` |"] : []),
  ].join("\n"));
  write(cwd, "src/insight/eligibility.ts", `export const AXIS_TAGS = new Set([\n  "cursor-response"${patched ? ', "chatgpt-response"' : ""},\n]);\n`);
}

function record(tag: string, commit: string, version: string) {
  return JSON.stringify({
    sourceTag: tag, sourceCommit: commit, workerVersion: version, releaseTag: `v${version}`,
    releaseName: `Second Brain Worker v${version} (bundled with Desktop ${version})`,
    releaseUrl: `https://github.com/rahilp/second-brain-cloudflare/releases/tag/${tag}`,
  }, null, 2) + "\n";
}

function fixture() {
  const cwd = mkdtempSync(join(tmpdir(), "sb-import-release-"));
  repositories.push(cwd);
  git(cwd, "init", "-b", "main");
  git(cwd, "config", "user.name", "Release test");
  git(cwd, "config", "user.email", "release-test@example.test");
  overlayFiles(cwd, "0");
  write(cwd, "src/removed.ts", "remove me\n");
  write(cwd, ".github/workflows/ci.yml", "name: source ci\n");
  commit(cwd, "upstream 4.0.0");
  const source = git(cwd, "rev-parse", "HEAD");
  git(cwd, "tag", "installer-v4.0.0");

  git(cwd, "checkout", "-b", "upstream");
  overlayFiles(cwd, "1");
  git(cwd, "rm", "src/removed.ts");
  write(cwd, ".github/workflows/ci.yml", "name: target ci\n");
  commit(cwd, "upstream 4.0.1");
  const target = git(cwd, "rev-parse", "HEAD");
  git(cwd, "tag", "installer-v4.0.1");

  git(cwd, "checkout", "-B", "main", source);
  overlayFiles(cwd, "0", true);
  write(cwd, "scripts/fork-only.mjs", "export const fork = true;\n");
  write(cwd, ".github/upstream-release.json", record("installer-v4.0.0", source, "4.0.0"));
  commit(cwd, "fork overlays");
  return { cwd, source, target };
}

afterEach(() => {
  for (const cwd of repositories.splice(0)) rmSync(cwd, { recursive: true, force: true });
});

describe("prepareUpstreamRelease", () => {
  it("imports only upstream-owned files, reapplies overlays and stages the result", () => {
    const { cwd, target } = fixture();
    const result = prepareUpstreamRelease({ cwd, targetTag: "installer-v4.0.1", expectedCommit: target });

    expect(result.version).toBe("4.0.1");
    expect(readFileSync(join(cwd, "src/example.ts"), "utf8")).toContain('"1"');
    expect(existsSync(join(cwd, "src/removed.ts"))).toBe(false);
    expect(readFileSync(join(cwd, "AI_Instructions/CHATGPT_INSTRUCTIONS.md"), "utf8")).toContain("chatgpt-response");
    expect(readFileSync(join(cwd, "src/insight/eligibility.ts"), "utf8")).toContain("chatgpt-response");
    expect(readFileSync(join(cwd, ".github/workflows/ci.yml"), "utf8")).toContain("source ci");
    expect(readFileSync(join(cwd, "scripts/fork-only.mjs"), "utf8")).toContain("fork = true");
    expect(JSON.parse(readFileSync(join(cwd, ".github/upstream-release.json"), "utf8"))).toMatchObject({
      sourceTag: "installer-v4.0.1", sourceCommit: target, workerVersion: "4.0.1",
    });
    expect(git(cwd, "diff", "--cached", "--name-only").split("\n")).toContain("src/example.ts");
  });

  it("refuses local drift before writing any release files", () => {
    const { cwd } = fixture();
    write(cwd, "src/example.ts", "fork drift\n");
    commit(cwd, "unsupported fork change");

    expect(() => prepareUpstreamRelease({ cwd, targetTag: "installer-v4.0.1" })).toThrow("fork changes collide");
    expect(readFileSync(join(cwd, "src/example.ts"), "utf8")).toBe("fork drift\n");
  });

  it("refuses an unexpected commit and leaves the checkout untouched", () => {
    const { cwd, target } = fixture();
    expect(() => prepareUpstreamRelease({ cwd, targetTag: "installer-v4.0.1", expectedCommit: `${target}0` })).toThrow("expected commit");
    expect(git(cwd, "status", "--porcelain")).toBe("");
  });

  it("refuses an unclean checkout", () => {
    const { cwd } = fixture();
    write(cwd, "note.txt", "local\n");
    expect(() => prepareUpstreamRelease({ cwd, targetTag: "installer-v4.0.1" })).toThrow("not clean");
    expect(existsSync(join(cwd, "note.txt"))).toBe(true);
  });

  it.each(["installer-v4.0.0", "installer-v4.0.1-beta.1", "installer-v5.0.0"])(
    "stops at a non-upgrade or unreviewed major release %s", (targetTag) => {
      const { cwd } = fixture();
      expect(() => prepareUpstreamRelease({ cwd, targetTag })).toThrow(/not newer|stable installer/);
      expect(git(cwd, "status", "--porcelain")).toBe("");
    },
  );

  it("validates new overlay anchors before writing any files", () => {
    const { cwd } = fixture();
    git(cwd, "checkout", "upstream");
    overlayFiles(cwd, "2");
    write(cwd, "public/index.html", "no auth script");
    commit(cwd, "remove an overlay anchor");
    git(cwd, "tag", "installer-v4.0.2");
    git(cwd, "checkout", "main");
    expect(() => prepareUpstreamRelease({ cwd, targetTag: "installer-v4.0.2" })).toThrow("overlay anchor");
    expect(git(cwd, "status", "--porcelain")).toBe("");
  });

  it("rejects changes to the pinned base revision", () => {
    const { cwd, target } = fixture();
    git(cwd, "tag", "-f", "installer-v4.0.0", target);
    expect(() => prepareUpstreamRelease({ cwd, targetTag: "installer-v4.0.1" })).toThrow("sourceCommit");
    expect(git(cwd, "status", "--porcelain")).toBe("");
  });

  it("refuses an upstream symlink before it changes the checkout", () => {
    const { cwd } = fixture();
    git(cwd, "checkout", "upstream");
    overlayFiles(cwd, "2");
    symlinkSync("example.ts", join(cwd, "src", "unsafe-link.ts"));
    commit(cwd, "unsafe 4.0.2");
    git(cwd, "tag", "installer-v4.0.2");
    git(cwd, "checkout", "main");

    expect(() => prepareUpstreamRelease({ cwd, targetTag: "installer-v4.0.2" })).toThrow("unsupported blob with mode 120000");
    expect(existsSync(join(cwd, "src", "unsafe-link.ts"))).toBe(false);
  });
});
