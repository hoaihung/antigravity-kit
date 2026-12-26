#!/usr/bin/env bash
# antigravity-kit — Author: Hoài Hưng (https://github.com/hoaihung)
set -euo pipefail

LANG_CHOICE="en"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --lang)
      LANG_CHOICE="${2:-en}"
      shift 2
      ;;
    *)
      echo "Unknown option: $1 (usage: ./install.sh [--lang en|vi])" >&2
      exit 1
      ;;
  esac
done

if [[ "$LANG_CHOICE" != "en" && "$LANG_CHOICE" != "vi" ]]; then
  echo "Invalid --lang value: $LANG_CHOICE (use 'en' or 'vi')" >&2
  exit 1
fi

KIT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GEMINI_HOME="$HOME/.gemini"
CONFIG_DIR="$GEMINI_HOME/config"
HOOKS_DST="$CONFIG_DIR/hooks"
SKILLS_DST="$CONFIG_DIR/skills"
TS="$(date +%Y%m%d-%H%M%S)"

echo "Installing antigravity-kit by Hoài Hưng (https://github.com/hoaihung)..."
mkdir -p "$GEMINI_HOME" "$HOOKS_DST" "$SKILLS_DST"

# 1. Backup & install global rule
if [[ "$LANG_CHOICE" == "vi" ]]; then
  RULE_SRC="$KIT_ROOT/rules/GEMINI.vi.md"
else
  RULE_SRC="$KIT_ROOT/rules/GEMINI.md"
fi

if [[ -f "$GEMINI_HOME/GEMINI.md" ]]; then
  cp "$GEMINI_HOME/GEMINI.md" "$GEMINI_HOME/GEMINI.md.$TS.bak"
  echo "Backed up GEMINI.md -> GEMINI.md.$TS.bak"
fi
cp "$RULE_SRC" "$GEMINI_HOME/GEMINI.md"
echo "Installed GEMINI.md ($LANG_CHOICE) -> $GEMINI_HOME/GEMINI.md"

# 2. Backup & install hooks
if [[ -f "$CONFIG_DIR/hooks.json" ]]; then
  cp "$CONFIG_DIR/hooks.json" "$CONFIG_DIR/hooks.json.$TS.bak"
  echo "Backed up hooks.json -> hooks.json.$TS.bak"
fi
cp "$KIT_ROOT/hooks/hooks.json" "$CONFIG_DIR/hooks.json"
cp "$KIT_ROOT/hooks/"*.mjs "$HOOKS_DST/"
echo "Installed 4 Active Hooks -> $HOOKS_DST"

# 3. Install 4 custom skills
for dir in "$KIT_ROOT/skills/"*; do
  name="$(basename "$dir")"
  rm -rf "$SKILLS_DST/$name"
  cp -r "$dir" "$SKILLS_DST/$name"
  echo "Installed skill: $name"
done

echo ""
echo "Done! Run 'node tests/hooks.test.mjs --hooks-dir \"$HOOKS_DST\"' to verify."
