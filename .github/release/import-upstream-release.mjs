#!/usr/bin/env node

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { FORK_OVERLAY_PATHS, applyForkOverlayText } from "./apply-fork-release-overlays.mjs";

const RECORD_PATH = ".github/upstream-release.json";
const TAG_RE = /^installer-v4\.(\d+)\.(\d+)$/;

function git(cwd, args, options = {}) {
  const output = execFileSync("git", args, {
    cwd, maxBuffer: 16 * 1024 * 1024, encoding: options.encoding ?? "utf8", input: options.input, stdio: ["pipe", "pipe", "pipe"],
  });
  return Buffer.isBuffer(output) ? output : output.trim();
}

function gitBuffer(cwd, args) {
  return git(cwd, args, { encoding: "buffer" });
}

function fail(message) {
  throw new Error(`Upstream release import refused: ${message}`);
}

function parseTag(tag) {
  const match = TAG_RE.exec(tag);
  if (!match) fail(`expected a stable installer-v4.<minor>.<patch> tag, received ${tag}`);
  return { minor: Number(match[1]), patch: Number(match[2]) };
}

function compareVersions(a, b) {
  return a.minor - b.minor || a.patch - b.patch;
}

// Compare Git's file modes and object IDs in bulk. Avoid reading large binaries
// into JS and distinguish deletions from an unreadable object.
function inventory(cwd, revision) {
  const files = new Map();
  for (const record of gitBuffer(cwd, ["ls-tree", "-rz", revision]).toString().split("\0")) {
    if (!record) continue;
    const split = record.indexOf("\t");
    const path = record.slice(split + 1);
    if (path === ".github" || path.startsWith(".github/")) continue;
    const meta = record.slice(0, split);
    const [mode, type] = meta.split(" ");
    if (!["100644", "100755"].includes(mode)) fail(`${revision}:${path} is an unsupported ${type} with mode ${mode}`);
    files.set(path, meta);
  }
  return files;
}

function fileText(cwd, revision, path) {
  return gitBuffer(cwd, ["show", `${revision}:${path}`]).toString("utf8");
}

function sourceVersion(cwd, revision) {
  const content = fileText(cwd, revision, "src/env.ts");
  const version = content?.match(/SB_VERSION\s*=\s*"(4\.\d+\.\d+)"/)?.[1];
  if (!version) fail(`${revision} has no readable src/env.ts version`);
  return version;
}

function releaseRecord(tag, commit, version) {
  return {
    sourceTag: tag,
    sourceCommit: commit,
    workerVersion: version,
    releaseTag: `v${version}`,
    releaseName: `Second Brain Worker v${version} (bundled with Desktop ${version})`,
    releaseUrl: `https://github.com/rahilp/second-brain-cloudflare/releases/tag/${tag}`,
  };
}

function readRecord(cwd) {
  let record;
  try {
    record = JSON.parse(readFileSync(resolve(cwd, RECORD_PATH), "utf8"));
  } catch (error) {
    fail(`cannot read ${RECORD_PATH}: ${error.message}`);
  }
  for (const key of ["sourceTag", "sourceCommit", "workerVersion", "releaseTag", "releaseName", "releaseUrl"]) {
    if (typeof record[key] !== "string" || !record[key]) fail(`${RECORD_PATH} is missing ${key}`);
  }
  return record;
}

function planImport(cwd, base, target) {
  const previous = inventory(cwd, base);
  const next = inventory(cwd, target);
  const fork = inventory(cwd, "HEAD");
  const overlays = new Map();
  const paths = [];
  for (const path of new Set([...previous.keys(), ...next.keys()])) {
    if (FORK_OVERLAY_PATHS.includes(path)) {
      if (!previous.has(path) || !next.has(path)) fail(`missing required overlay path ${path}`);
      const expected = applyForkOverlayText(path, fileText(cwd, base, path));
      if (fileText(cwd, "HEAD", path) !== expected) fail(`fork overlay has drifted: ${path}`);
      overlays.set(path, applyForkOverlayText(path, fileText(cwd, target, path)));
    } else if (fork.get(path) !== previous.get(path)) {
      fail(`fork changes collide with upstream path ${path}`);
    }
    if (previous.get(path) === next.get(path)) continue;
    if (!previous.has(path) && existsSync(resolve(cwd, path))) fail(`path already exists: ${path}`);
    paths.push(path);
  }
  if (overlays.size !== FORK_OVERLAY_PATHS.length) fail("missing overlay inputs");
  return { paths, overlays };
}

function restorePaths(cwd, target, paths) {
  if (paths.length === 0) return;
  git(cwd, [
    "--literal-pathspecs", "restore", `--source=${target}`, "--worktree", "--staged",
    "--pathspec-from-file=-", "--pathspec-file-nul",
  ], { input: Buffer.from(`${paths.join("\0")}\0`) });
}

/** @param {{cwd?: string, targetTag: string, expectedCommit?: string}} options */
export function prepareUpstreamRelease({ cwd = process.cwd(), targetTag, expectedCommit }) {
  if (!targetTag) fail("an upstream tag is required");
  if (git(cwd, ["status", "--porcelain=v1", "--untracked-files=all"])) fail("worktree or index is not clean");
  const current = readRecord(cwd);
  const currentVersion = parseTag(current.sourceTag);
  const targetVersion = parseTag(targetTag);
  if (compareVersions(targetVersion, currentVersion) <= 0) fail(`${targetTag} is not newer than ${current.sourceTag}`);

  const sourceCommit = git(cwd, ["rev-parse", `refs/tags/${current.sourceTag}^{commit}`]);
  if (sourceCommit !== current.sourceCommit) fail(`${RECORD_PATH} sourceCommit does not match ${current.sourceTag}`);
  if (sourceVersion(cwd, sourceCommit) !== current.workerVersion) fail(`${RECORD_PATH} workerVersion does not match ${current.sourceTag}`);

  const targetCommit = git(cwd, ["rev-parse", `refs/tags/${targetTag}^{commit}`]);
  if (expectedCommit && targetCommit !== expectedCommit) fail(`${targetTag} resolved to ${targetCommit}, not the expected commit`);
  try { git(cwd, ["merge-base", "--is-ancestor", sourceCommit, targetCommit]); }
  catch { fail(`${targetTag} is not descended from ${current.sourceTag}`); }
  const targetWorkerVersion = sourceVersion(cwd, targetCommit);
  if (targetWorkerVersion !== `4.${targetVersion.minor}.${targetVersion.patch}`) {
    fail(`${targetTag} does not contain Worker v4.${targetVersion.minor}.${targetVersion.patch}`);
  }

  const { paths, overlays } = planImport(cwd, sourceCommit, targetCommit);
  restorePaths(cwd, targetCommit, paths);
  for (const [path, content] of overlays) writeFileSync(resolve(cwd, path), content);
  writeFileSync(resolve(cwd, RECORD_PATH), `${JSON.stringify(releaseRecord(targetTag, targetCommit, targetWorkerVersion), null, 2)}\n`);
  // restore staged the imported paths, including upstream deletions. Only the
  // textual overlays and release record still need staging.
  git(cwd, ["add", "--", ...FORK_OVERLAY_PATHS, RECORD_PATH]);
  return { paths, sourceCommit, targetCommit, version: targetWorkerVersion };
}

const scriptPath = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === scriptPath) {
  const result = prepareUpstreamRelease({ targetTag: process.argv[2], expectedCommit: process.argv[3] });
  console.log(`Prepared upstream Worker v${result.version} from ${result.sourceCommit} to ${result.targetCommit}.`);
}
