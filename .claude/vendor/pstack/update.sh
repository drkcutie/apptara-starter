#!/usr/bin/env bash
set -euo pipefail

commit="${1:-aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb}"
upstream="https://raw.githubusercontent.com/cursor/plugins/$commit/harness/pstack/claude-code"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
claude_dir="$(cd "$here/../.." && pwd)"
skills=(
  create-verification-skill
  maintain-verification-skill
  create-formal-verification-skill
  maintain-formal-verification-skill
)
files=(
  LICENSE
  docs/harness/claude-code.md
  skills/create-verification-skill/SKILL.md
  skills/create-verification-skill/references/feature-map-example/README.md
  skills/create-verification-skill/references/feature-map-example/create-note.md
  skills/create-verification-skill/references/feature-map-example/search.md
  skills/maintain-verification-skill/SKILL.md
  skills/create-formal-verification-skill/SKILL.md
  skills/maintain-formal-verification-skill/SKILL.md
)

fresh="$(mktemp -d)"
trap 'rm -rf "$fresh"' EXIT

for file in "${files[@]}"; do
  mkdir -p "$fresh/$(dirname "$file")"
  curl -fsSL "$upstream/$file" -o "$fresh/$file"
done

patch --directory="$fresh" --strip=1 --forward --batch --silent <"$here/claude-skills-path.patch"

if [[ "${CHECK_ONLY:-}" == "true" ]]; then
  for file in "${files[@]}"; do
    [[ "$file" == LICENSE ]] && continue
    diff -u "$fresh/$file" "$claude_dir/$file"
  done
  echo "The vendored pstack files match $commit with the recorded patch applied."
  exit 0
fi

for skill in "${skills[@]}"; do
  rm -rf "${claude_dir:?}/skills/$skill"
  cp -R "$fresh/skills/$skill" "$claude_dir/skills/$skill"
  cp "$fresh/LICENSE" "$claude_dir/skills/$skill/LICENSE"
done
mkdir -p "$claude_dir/docs/harness"
cp "$fresh/docs/harness/claude-code.md" "$claude_dir/docs/harness/claude-code.md"
cp "$fresh/LICENSE" "$claude_dir/docs/harness/LICENSE"
cp "$fresh/LICENSE" "$here/LICENSE"
echo "Vendored pstack at $commit with the recorded patch applied."
