#!/usr/bin/env bash
# One-time setup for a RUN Coder workspace (Ubuntu). Safe to run again.
# Run inside the workspace:  bash ~/finance-hack/docs/coder-setup.sh
set -euo pipefail

REPO_URL="https://github.com/markhryt/finance-hack.git"
REPO_DIR="$HOME/finance-hack"

say() { printf '\n==> %s\n' "$*"; }

say "Node 22 + npm"
if ! command -v node >/dev/null || [ "$(node -v | cut -d. -f1)" != "v22" ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - >/dev/null
  sudo apt-get install -y -qq nodejs >/dev/null
fi

say "GitHub CLI (gh) + pnpm"
command -v gh >/dev/null || sudo apt-get install -y -qq gh >/dev/null
command -v pnpm >/dev/null || sudo npm i -g pnpm >/dev/null

say "Claude Code"
if [ ! -x "$HOME/.local/bin/claude" ]; then
  curl -fsSL https://claude.ai/install.sh | bash
fi
touch "$HOME/.bashrc"
grep -q 'HOME/.local/bin' "$HOME/.bashrc" || echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.bashrc"

say "Repo"
if [ ! -d "$REPO_DIR/.git" ]; then
  git clone -q "$REPO_URL" "$REPO_DIR"
else
  git -C "$REPO_DIR" pull --rebase -q || echo "(pull skipped: local changes)"
fi

say "Versions"
echo "node   $(node -v)"
echo "pnpm   $(pnpm -v)"
echo "gh     $(gh --version | head -1)"
echo "claude $("$HOME/.local/bin/claude" --version)"

cat <<'EOF'

Done. Two steps left, both need you:
  1. GitHub (so you can push):   gh auth login   then   gh auth setup-git
  2. Claude:                     source ~/.bashrc && cd ~/finance-hack && claude
EOF
