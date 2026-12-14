# Second Brain Cloudflare personal fork handover

Last updated 14 December 2026, Australia/Brisbane.

## Current work and immediate next action

[Fork release 34571289](https://github.com/InfoAddict/second-brain-cloudflare/commit/345712892ae8b2dc8e094148bcd646d8bcd5e382) tracks [upstream 4.2.1](https://github.com/rahilp/second-brain-cloudflare/releases/tag/installer-v4.2.1). The [release record](.github/upstream-release.json) pins the original tag and commit. [CI passed](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/49196298332). The [release run](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/49196298410) completed the Worker and verification jobs before its separate email job failed. The [updater recheck](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/49196886860) correctly skipped publication and deployment.

**Notifications.** Use GitHub's built-in Actions notifications. Custom release emails are retired. The [scheduled updater](.github/workflows/upstream-release-update.yml) runs daily. The [Actions page](https://github.com/InfoAddict/second-brain-cloudflare/actions) reports check, publish, deployment and verification results. Delivery depends on the recipient's GitHub preferences.

**Next action.** On the next release, inspect the scheduled run's summary and compare its selected tag and commit with the release record. If it stops for review, inspect the first failing step and the upstream diff from the pinned source. Keep workflow changes separate from app imports.

## Maintaining the fork

- The daily check selects stable upstream installer releases. The [importer](.github/release/import-upstream-release.mjs) checks the pinned base, ancestry and matching Worker version, imports upstream changes outside `.github/`, then reapplies the [four file edits](.github/release/apply-fork-release-overlays.mjs). Keep other upstream files unchanged. A new major version, changed assumptions or a collision requires review.
- Fork operations live in [.github/release/](.github/release/). The [deployment workflow](.github/workflows/deploy-cloudflare.yml) runs the same [checks](.github/release/check-fork-release.sh) for manual integrations and automatic releases. The publisher recreates the tested Git tree in a fresh checkout and pushes only a fast-forward. Deployment checks the current main commit, binds existing resources and verifies the Worker. If deployment fails after publication, resolve the failure and rerun the failed jobs. The daily check does not redeploy a tag already recorded on main.
- For local validation use Node 22, `npm ci --legacy-peer-deps` and `bash .github/release/check-fork-release.sh`. Never deploy the stock configuration directly to an existing instance. Preserve the previous Worker version for rollback and check database compatibility before reverting an upgrade.

## Purpose and source map

Fork of a self-hosted Cloudflare memory service for MCP-compatible AI tools.

**Declared stack:** TypeScript Cloudflare Worker with MCP/REST surfaces, database files, installer tooling and integrations.

- src/: Worker implementation.
- db/: schema/database assets.
- installer/, integrations/ and AI_Instructions/: distribution and client guidance.

## Source checkpoint and milestones at 15 November

- Source repository: [InfoAddict/second-brain-cloudflare](https://github.com/InfoAddict/second-brain-cloudflare).
- Visibility at inventory: public.
- Default branch: `main`.
- Exact pre-documentation head: `2f9293ac089be1561db6ef3ddb6b671573e24e09`.
- Source tree SHA: `58eff4aab1364d9ed5ebd760a6433d4523f35990`.
- These identify the source inspected, not a newly verified deployment.

- [2f9293a](https://github.com/InfoAddict/second-brain-cloudflare/commit/2f9293ac089be1561db6ef3ddb6b671573e24e09) (2026-11-11, UTC): Merge tag 'installer-v4.0.3' into upstream-worker/v4.0.3.
- [18f065f](https://github.com/InfoAddict/second-brain-cloudflare/commit/18f065ff74469c0eb0e69a715238fd06dff1b829) (2026-11-10, UTC): Merge pull request #397 from rahilp/release/4.0.3.
- [e3a85e2](https://github.com/InfoAddict/second-brain-cloudflare/commit/e3a85e232779b4d796434a2f2670e9725057820e) (2026-11-10, UTC): chore: release app 4.0.3 + Worker 4.0.3.
- [c39cc3c](https://github.com/InfoAddict/second-brain-cloudflare/commit/c39cc3cec864b05812cd7f14f505119d8a26d047) (2026-11-10, UTC): docs(changelog): record 4.0.3.
- [39634d6](https://github.com/InfoAddict/second-brain-cloudflare/commit/39634d6f5f0b3a8c864026c3327dc080e9ca6eb1) (2026-11-10, UTC): Merge pull request #396 from rahilp/fix/vectorize-missing-metadata-index.

Commit titles report recorded changes. They are not fresh test, CI, browser or provider results.

## Existing decisions and boundaries

- This is a personal fork of rahilp/second-brain-cloudflare, not a new upstream contribution.
- Local installations pointing at the upstream repository are not proof that they use this fork.
- Do not copy private brain entries, credentials, account configuration or deployment state into this public repository.

Preserve the relevant existing instructions and release route. This checkpoint does not create a portfolio-wide publishing policy.

## Inventory limits at 15 November

- Latest source history follows upstream Worker/installer 4.0.3.
- No fork-specific active implementation task was identified in reviewed history.
- Upstream installation troubleshooting was not assigned to this fork; validate lineage and source before importing any such context.

No identifiable project-specific chat was found in the reviewed history inventory for this repository.
That is a coverage limit, not proof that no other chat, local work or decision exists.
No matching owned-fork checkout was inspected. A same-named local checkout points to the upstream repository and is not evidence of this fork state.

## Portable source references

- [README.md](README.md).
- [CHANGELOG.md](CHANGELOG.md).
- [package.json](package.json).
- [AI_Instructions](AI_Instructions).
- [docs](docs).

Existing specialised status/design/operating documents remain supporting records; they were not replaced.
Read linked documents for the selected task and reconcile their dates against current source.

## Inventory evidence at 15 November

- Fresh authenticated GitHub reads established metadata, branch source, root paths and the commit history above.
- Selected source documentation and declared manifests informed this record.
- No application build, test, dependency install, rendered-browser check or live-provider workflow was run.
- Deployment, credentials, service readiness and current runtime behaviour remain unverified here.
- README completion labels and older evidence retain their original dates and scope.
- Recheck the branch head before publishing, and merge concurrent handover changes instead of overwriting them.

## Resume sequence

1. Read [AGENTS.md](AGENTS.md) and this handover, then the linked project contracts relevant to the request.
2. Inspect the actual branch/worktree and current remote source. Preserve unrelated and untracked work.
3. Read the tagged changelog and compare the fork with the release under review.
4. Verify only the selected task with appropriate checks; obtain any release authority required by the current request.
5. Update this handover before finishing, distinguishing local, committed, pushed, deployed and observed results.

## Session log

### 14 December 2026 · native notifications

- Retired the custom release sender, its test mode and its workflow job at the owner's request. Scheduled checks and manual deploys report their own status in GitHub Actions. Verification writes a run summary only after the live version and empty-list checks pass.
- Confirmed the scheduled actor and unchanged cron. The [follow-up updater check](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/49197258906) and [verify-only check](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/49197310118) both passed without a second deployment. Typecheck and 46 focused tests passed locally after the notification code was removed.

### 14 December 2026 · release verification

- The dashboard opened the correct sample memory across sign-in and again for a second link in an authenticated local browser. The local and hosted desktop and mobile sign-in checks passed. The release job passed its 50 smoke checks. The verification job reported 4.2.1 and a successful empty-list check. The scheduled update path was exercised by manual dispatch on the same release.
- Cloudflare rejected the independent email request with HTTP 401. Removed the deployment token fallback before the decision to retire custom mail. No second Worker deployment is required for workflow-only maintenance. Updated setup-node in CI and release jobs. Typecheck, 41 focused tests and four missing-token cases passed locally.

### 14 December 2026 · approved implementation

- Upgraded the fork source from 4.0.7 to 4.2.1. Adopted upstream hashtag handling, sign-in behaviour, tests, package manifests and Worker configuration. Retained dashboard entry links and ChatGPT tag handling. Dropped the custom 30-second sign-in timeout. No database files changed.
- Replaced the upstream merge and workflow conflict process with a tagged source import. Kept the fork workflows independent, adopted sequential CPU tests, and moved release notification out of the app to a separate Actions job using Cloudflare Email Service.
- Local typecheck, scope, predeploy and Worker dry-run passed. The complete release run passed 9,603 tests across two phases with 99 skipped and one todo. All 50 smoke checks passed on the final run. An earlier run had one local MCP connection failure. Restored upstream's evaluation isolation test unchanged and moved the deployment helpers out of its script tree.
- Rehearsed a 4.0.7 to 4.2.1 import in an isolated repository. The resulting application and release record matched this candidate, excluding upstream GitHub configuration. Release detection recognised the pinned upstream tag without preparing an update.

### 14 December 2026 · initial assessment

- Compared the fork with its exact upstream base, `installer-v4.0.7`, then reviewed `installer-v4.2.1` at `4c8c3bc4`. Eight files differ in `src/` and `public/` at the base. No database directory changes were found through 4.2.1. The stock dashboard lacks `?entry=` and the 30-second sign-in timeout. The release email route is specific to this fork. The [desktop updater](https://github.com/rahilp/second-brain-cloudflare/blob/installer-v4.2.1/installer/src-tauri/src/worker_url.rs) needs a workers.dev address to identify a Worker.
- Checked the [4.0.7 release run](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/46723058132) and the [latest blocked run](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/49130683141). Three runs targeting 4.1.0 or 4.1.1 stopped for review of upstream CI changes. None attempted 4.2.1. A separate Git merge simulation against 4.2.1 found conflicts in insight eligibility, hashtag parsing and three test files.
- The unmodified 4.2.1 parser passed all 11 fork extraction tests. In a temporary source copy, the [existing overlay script](.github/release/apply-fork-release-overlays.mjs) and [dashboard module](public/js/dashboard-entry-deep-link.js) passed the 18 focused checks covering those same 11 cases, link parsing and wiring, and AI instructions and tag classification. These were isolated tests using locally installed Vitest. No full release suite, browser check, live probe, application edit, merge, push or deployment. Only the local handover changed during that assessment.

### 30 November 2026

- [Original workflow review](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/46251575447) · [4.0.4 changelog](https://github.com/rahilp/second-brain-cloudflare/blob/installer-v4.0.4/CHANGELOG.md) · [4.0.4 release run](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/46345972053) · [4.0.6 merge](https://github.com/InfoAddict/second-brain-cloudflare/commit/e50f78edd4047d6f2cfb8948a4c2cf71b4abbcc5) · [4.0.6 release run](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/46346183770)
- Reviewed the manual desktop-tagging workflow and integrated upstream `installer-v4.0.4` into fork v4.0.3. The automatic updater will recognise the integrated tag from its Git ancestry and release record.
- Resolved the dashboard architecture conflict using the fork overlay, removed the superseded one-year OAuth settings, and covered the workflow-review email with a regression test.
- Local typecheck, scope check, predeploy guard, Wrangler dry-run and release suite passed. The suite recorded 9,147 passing tests across its two phases, 94 skipped and one todo.
- Ran the updater through v4.0.6 at the owner's request. Its merge contains the v4.0.5 overnight summary fix and the v4.0.6 MCP performance change. Verified the exact upstream tag as the second parent and the fork's notification and deployment code against the reviewed merge. The updater's test, deployment and notification jobs passed. Its authenticated version and empty-list checks passed, as did the desktop and mobile sign-in page smoke checks.
- Triaged Impeccable's pulsing-dot finding on the labelled search/remember control. Its dot uses static colours. The detector exception covers this rule only in `public/index.html`.

### 15 November 2026

- Requested: portable handover and required session continuity.
- Prepared: this source-based handover and the shared workflow in AGENTS.md; existing instruction text retained.
- Checked: remote source metadata, commit messages and available project documents.
- Not checked: application/runtime behaviour, provider/deployment state or other machines. Local status is limited to the dated inventory above.
- Next: Read README and CHANGELOG, compare this fork with its upstream, then confirm the intended fork-maintenance task without touching a live private memory service.

## Resume prompt

> Read AGENTS.md and handover.md. Check the current source and worktree, preserve other work, and continue only the next scoped task. Treat historical claims as dated evidence. Update handover.md with actual checks and unfinished work before finishing.
