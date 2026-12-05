#!/bin/sh
# One-time setup for a RUN Coder workspace (Ubuntu). Safe to run again.
# Run inside the workspace:  sh ~/finance-hack/docs/coder-setup.sh
# POSIX sh (Coder Agents and the web terminal may run sh, not bash). Everything installs under $HOME,
# because only /home/coder survives a workspace restart (apt and /usr changes are reset).
# Optional env: SKIP_CLAUDE=1 (skip the Claude Code installer), SKIP_NPM=1 (skip npm ci).
set -e   # not -u: nvm.sh reads unset variables

REPO_URL="https://github.com/markhryt/finance-hack.git"
REPO_DIR="$HOME/finance-hack"
NEED_NODE_MAJOR=22   # server/package.json and archil/package.json need node >= 22.18; v26 (this template's nvm Node) is fine.

say() { printf '\n==> %s\n' "$*"; }

export PATH="$HOME/.local/bin:$PATH"
export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" || true

say "Node (need v$NEED_NODE_MAJOR or newer)"
node_major() { node -v 2>/dev/null | sed 's/^v//; s/\..*//'; }
if [ "$(node_major || echo 0)" -lt "$NEED_NODE_MAJOR" ] 2>/dev/null || ! command -v node >/dev/null 2>&1; then
  # nvm lives in $HOME, so it survives restarts (NodeSource/apt does not).
  if [ ! -s "$NVM_DIR/nvm.sh" ]; then
    touch "$HOME/.bashrc"
    curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | sh
  fi
  . "$NVM_DIR/nvm.sh"
  nvm install "$NEED_NODE_MAJOR"
  nvm alias default "$NEED_NODE_MAJOR" >/dev/null
fi
echo "node $(node -v), npm $(npm -v)"

say "GitHub CLI (gh) in ~/.local/bin"
if ! command -v gh >/dev/null 2>&1; then
  case "$(uname -m)" in x86_64) GH_ARCH=amd64 ;; aarch64|arm64) GH_ARCH=arm64 ;; *) GH_ARCH="" ;; esac
  if [ -n "$GH_ARCH" ]; then
    GH_VER="$(curl -fsSL https://api.github.com/repos/cli/cli/releases/latest | sed -n 's/.*"tag_name": *"v\([^"]*\)".*/\1/p' | head -1)"
    if [ -n "$GH_VER" ]; then
      mkdir -p "$HOME/.local/bin"
      TMP="$(mktemp -d)"
      curl -fsSL "https://github.com/cli/cli/releases/download/v${GH_VER}/gh_${GH_VER}_linux_${GH_ARCH}.tar.gz" | tar -xz -C "$TMP"
      cp "$TMP/gh_${GH_VER}_linux_${GH_ARCH}/bin/gh" "$HOME/.local/bin/gh"
      rm -rf "$TMP"
    else
      echo "(could not look up the gh release; install it by hand, see docs/CODER-HOWTO.md step 5)"
    fi
  fi
fi

say "Claude Code"
if [ "${SKIP_CLAUDE:-0}" = "1" ]; then
  echo "(skipped)"
elif [ ! -x "$HOME/.local/bin/claude" ]; then
  curl -fsSL https://claude.ai/install.sh | bash || echo "(claude install failed; re-run later or install by hand)"
fi

say "PATH for new shells"
touch "$HOME/.bashrc"
grep -q 'HOME/.local/bin' "$HOME/.bashrc" || echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.bashrc"

say "Repo"
if [ ! -d "$REPO_DIR/.git" ]; then
  GIT_TERMINAL_PROMPT=0 git clone -q "$REPO_URL" "$REPO_DIR"
else
  git -C "$REPO_DIR" pull --rebase -q || echo "(pull skipped: local changes)"
fi

say "Dependencies (npm, the repo uses package-lock.json) and .env"
if [ "${SKIP_NPM:-0}" != "1" ]; then
  for d in server archil sim; do
    if [ -f "$REPO_DIR/$d/package-lock.json" ] && [ ! -d "$REPO_DIR/$d/node_modules" ]; then
      (cd "$REPO_DIR/$d" && npm ci --no-audit --no-fund --silent) || echo "(npm ci failed in $d)"
    fi
  done
fi
[ -f "$REPO_DIR/.env" ] || { : > "$REPO_DIR/.env"; }
chmod 600 "$REPO_DIR/.env"   # keys go here (ARCHIL_API_KEY, ARCHIL_REGION, OP_KEY); it is gitignored

say "Versions"
echo "node   $(node -v)"
echo "gh     $(gh --version 2>/dev/null | head -1 || echo missing)"
echo "claude $("$HOME/.local/bin/claude" --version 2>/dev/null || echo missing)"

cat <<'EOF'

Done. Steps left, all need you:
  1. GitHub (so you can push). Pick one:
     a) SSH key: copy your Coder SSH key from https://coder.c1.workshop.cdr.dev/settings/ssh-keys,
        add it at https://github.com/settings/ssh/new, then
        git -C ~/finance-hack remote set-url origin git@github.com:markhryt/finance-hack.git
     b) gh login:  gh auth login -p https -w   then   gh auth setup-git
  2. Claude:  cd ~/finance-hack && claude      (start it from the repo root so the team-sync hook runs)
  3. Run the server detached and get the preview URL: see docs/CODER-HOWTO.md "Run the server".
EOF
