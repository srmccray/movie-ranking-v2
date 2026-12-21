#!/bin/sh
set -e

REPO_ROOT="$(git rev-parse --show-toplevel)"
HOOKS_DIR="$REPO_ROOT/.git/hooks"

mkdir -p "$HOOKS_DIR"
cp "$REPO_ROOT/scripts/hooks/pre-commit" "$HOOKS_DIR/pre-commit"
cp "$REPO_ROOT/scripts/hooks/commit-msg" "$HOOKS_DIR/commit-msg"
cp "$REPO_ROOT/scripts/hooks/pre-push" "$HOOKS_DIR/pre-push"
chmod +x "$HOOKS_DIR/pre-commit" "$HOOKS_DIR/commit-msg" "$HOOKS_DIR/pre-push"
echo "Installed pre-commit, commit-msg, and pre-push hooks into $HOOKS_DIR"
