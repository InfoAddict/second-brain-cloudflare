#!/usr/bin/env bash
# Run from the repository root after npm ci --legacy-peer-deps.
set -euo pipefail

npm run typecheck
npm run check:scope

# Measure the CPU budgets one file at a time, outside the parallel suite.
cpu=(test/unit/quarantine-cold-cpu.test.ts test/unit/quarantine-score.test.ts test/unit/versions-chain.test.ts)
exclude=()
for file in "${cpu[@]}"; do
  test -f "$file"
  exclude+=(--exclude "$file")
done
npm test -- "${exclude[@]}"
npm test -- --no-file-parallelism "${cpu[@]}"
npm run predeploy
# Includes a Wrangler dry-run and real workerd checks with disposable D1 and KV.
npm run smoke
