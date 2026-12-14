import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { SB_VERSION } from "../../src/env";
import { extractHashtags } from "../../src/text/hashtags";

const read = (path: string) => readFileSync(path, "utf8");
const workflow = read(".github/workflows/deploy-cloudflare.yml");
const schedule = read(".github/workflows/upstream-release-update.yml");
const gate = read(".github/release/check-fork-release.sh");
const state = JSON.parse(read(".github/upstream-release.json"));

describe("fork release contract", () => {
  it("records the exact Worker tag and revision", () => {
    expect(state.workerVersion).toBe(SB_VERSION);
    expect(state.sourceCommit).toMatch(/^[a-f0-9]{40}$/);
    expect(state.sourceTag).toBe(`installer-v${SB_VERSION}`);
    expect(state.releaseTag).toBe(`v${SB_VERSION}`);
    expect(state.releaseUrl).toBe(`https://github.com/rahilp/second-brain-cloudflare/releases/tag/${state.sourceTag}`);
  });

  it("keeps stream hashtags intact with the upstream parser", () => {
    expect(extractHashtags("BREADCRUMB · #job-search done: note #upgrade-the-system #298")).toEqual({
      cleanContent: "BREADCRUMB · done: note #298",
      hashtags: ["job-search", "upgrade-the-system"],
    });
  });

  it("uses a single release gate for scheduled and manual releases", () => {
    expect(schedule).toContain("uses: ./.github/workflows/deploy-cloudflare.yml");
    expect(schedule).not.toContain("upstream_repo:");
    for (const command of ["typecheck", "check:scope", "predeploy", "smoke"]) {
      expect(gate).toContain(`npm run ${command}`);
    }
    expect(gate).toContain('npm test -- --no-file-parallelism "${cpu[@]}"');
    const check = workflow.split("  check:\n")[1].split("  publish:\n")[0];
    expect(check).toContain("bash .github/release/check-fork-release.sh");
    expect(check).not.toMatch(/contents: write|secrets\./);
  });

  it("reproduces the checked tree in the publishing job before a non-force push", () => {
    const publish = workflow.split("  publish:\n")[1].split("  deploy:\n")[0];
    expect(publish).toContain("needs: check");
    expect(publish).toContain("needs.check.outputs.tree");
    expect(publish).toMatch(/test "\$\(git write-tree\)" = "\$TREE"[\s\S]*git push origin HEAD:refs\/heads\/main/);
    expect(publish).not.toMatch(/npm ci|npm test|--force/);
    expect(workflow).toContain("needs.publish.outputs.sha || github.sha");
    expect(workflow).toContain("Refuse stale deployments");
  });

  it("only announces success after live verification, without an email route in the app", () => {
    expect(workflow).toContain("needs.verify.result == 'success' && 'applied'");
    expect(workflow).toContain("node .github/release/verify-live-worker.mjs");
    expect(workflow).toContain("node .github/release/notify-release.mjs");
    const notify = workflow.split("  notify:\n")[1];
    expect(notify).toContain("secrets.EMAIL_API_TOKEN");
    expect(notify).not.toContain("secrets.CLOUDFLARE_API_TOKEN");
    expect(notify).toContain("::warning::No email sent");
    expect(notify).toContain('if [[ "$RELEASE_STATUS" == test ]]; then exit 1; fi');
    expect(workflow).not.toContain("RELEASE_NOTIFY_TOKEN");
    expect(read("src/routes/index.ts")).not.toContain("release-notification");
  });
});
