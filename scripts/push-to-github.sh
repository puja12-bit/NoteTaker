#!/usr/bin/env bash
set -e

REPO_URL="https://${GITHUB_TOKEN}@github.com/puja12-bit/NoteTaker.git"

git config user.email "agent@replit.com"
git config user.name "Replit Agent"

if git remote get-url github 2>/dev/null; then
  git remote set-url github "$REPO_URL"
else
  git remote add github "$REPO_URL"
fi

git push github main --force
echo "Push complete."
