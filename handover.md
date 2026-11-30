# Second Brain Cloudflare personal fork handover

Last updated 30 November 2026, Australia/Sydney.

## Current work and immediate next action

The fork release record now points to Worker v4.0.6, bundled with Desktop v4.0.6. The updater published this release automatically after the manual v4.0.4 integration. [v4.0.6 merge](https://github.com/InfoAddict/second-brain-cloudflare/commit/e50f78edd4047d6f2cfb8948a4c2cf71b4abbcc5)

During the v4.0.4 update, the scheduled updater stopped before it created a branch because upstream added a workflow. The reviewed workflow lets a maintainer manually tag a desktop release and start its installer build. Future upstream workflow changes still require review. [Original update run](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/46251575447) · [Tagged changelog](https://github.com/rahilp/second-brain-cloudflare/blob/installer-v4.0.4/CHANGELOG.md)

The merge adopts upstream's OAuth expiry fix in place of the fork's one-year limit and keeps the dashboard memory deep link alongside the new update banner. Blocked-update emails now identify the Actions run when workflow review is required and link to the draft PR when a merge needs resolving.

For the next update alert, open the scheduled updater's job summary and check the release tag against the fork record. The two release runs contain their test and live verification steps. [v4.0.4 deployment](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/46345972053) · [v4.0.6 updater and deployment](https://github.com/InfoAddict/second-brain-cloudflare/actions/runs/46346183770)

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

### 30 November 2026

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
