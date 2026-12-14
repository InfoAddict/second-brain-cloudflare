#!/usr/bin/env bash
# Only run in a clean CI checkout. Re-run in the publishing job with the tested
# tag and SHA, never with files supplied by the dependency install or tests.
set -euo pipefail
repo=rahilp/second-brain-cloudflare
state=.github/upstream-release.json
base=$(jq -er .sourceTag "$state")
target=${1:-}
if [[ -z "$target" ]]; then
  target=$(gh api "repos/$repo/releases?per_page=100" --jq '
    [.[] | select(.draft == false and .prerelease == false)
     | .tag_name | select(test("^installer-v[0-9]+[.][0-9]+[.][0-9]+$"))]
    | max_by(ltrimstr("installer-v") | split(".") | map(tonumber))')
fi
stable='^installer-v[0-9]+\.[0-9]+\.[0-9]+$'
[[ "$base" =~ $stable && "$target" =~ $stable ]] || { echo "Missing stable upstream release" >&2; exit 1; }
echo "tag=$target" >> "$GITHUB_OUTPUT"
remote=https://github.com/$repo.git
base_ref="refs/tags/$base"
target_ref="refs/tags/$target"
if [[ "$base" == "$target" ]]; then
  # Detect a retag without downloading the entire history on a no-op day.
  remote_sha=$(git ls-remote --exit-code "$remote" "$base_ref" "$base_ref^{}" | tail -1 | cut -f1)
  [[ "$remote_sha" == "$(jq -er .sourceCommit "$state")" ]] || { echo "Recorded tag moved" >&2; exit 1; }
  echo "Already tracking $target" >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi
git fetch --no-tags "$remote" "$base_ref:$base_ref" "$target_ref:$target_ref"
node .github/release/import-upstream-release.mjs "$target" "${2:-}"
{
  echo "commit=$(git rev-parse "$target_ref^{commit}")"
  echo "tree=$(git write-tree)"
} >> "$GITHUB_OUTPUT"
git diff --cached --stat
