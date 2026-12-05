# HowTo: run Claude Code in a Coder workspace

Each of us gets a Linux box on the event's Coder server and runs Claude there. That is also what the Coder prize asks for ("secure workspaces for devs and agents").

Server: https://coder.c1.workshop.cdr.dev

About 10 minutes. Steps 1, 5 and 6 need you in a browser.

## 1. Make a workspace (browser)
1. Sign in at https://coder.c1.workshop.cdr.dev/workspaces.
2. Click **Create workspace** and pick the template **tech-stack-builder**. Give it a short name, for example `run-p2`.
3. If the template asks for a repo, use `https://github.com/markhryt/finance-hack`. If it doesn't ask, the setup script clones it.
4. Wait until the status says **Started**.

## 2. Get a terminal in the workspace (pick one)
- **Quickest, no install:** on the workspace page, click **Terminal**. It opens a shell in the browser.
- **From your laptop over SSH (better for long sessions):**
  ```bash
  # Mac. This gets the CLI version that matches the server (Homebrew's is one version behind; it works but prints a warning)
  curl -fsSL https://coder.c1.workshop.cdr.dev/install.sh | sh
  # Windows: winget install Coder.Coder

  coder login https://coder.c1.workshop.cdr.dev   # browser opens; paste the token it shows
  coder config-ssh --yes                           # adds "<workspace>.coder" hosts to ~/.ssh/config
  ssh <workspace>.coder                            # e.g. ssh run-p2.coder
  ```
  VS Code or Cursor: **Remote-SSH**, then pick `<workspace>.coder`.

## 3. Run the setup script (in the workspace)
```bash
# If ~/finance-hack isn't there yet:
git clone https://github.com/markhryt/finance-hack.git ~/finance-hack

sh ~/finance-hack/docs/coder-setup.sh
```
It keeps the Node already in the workspace if it is v22 or newer (this template ships v26 through nvm; the repo needs 22.18+) and installs nvm Node only if not, then installs the GitHub CLI into `~/.local/bin` and Claude Code, pulls the repo, runs `npm ci` in `server/`, `archil/` and `sim/`, and creates a gitignored `.env` (mode 600). Everything goes under `/home/coder`, so it survives restarts. You can run it again safely. Skip the slow parts with `SKIP_CLAUDE=1` or `SKIP_NPM=1`. There is no Docker daemon in the workspace.

## 4. Check it
```bash
# open a new terminal (or: . ~/.profile) so PATH picks up ~/.local/bin
node -v        # v22 or newer (v26 on this template)
claude --version
```

## 5. GitHub login (needed to push)
This Coder server is not linked to GitHub, so `git push` fails until you do this once. Pick one:

**A. Your Coder SSH key (nothing to install).** Copy it from https://coder.c1.workshop.cdr.dev/settings/ssh-keys, add it at https://github.com/settings/ssh/new, then switch the remote to SSH:
```bash
git -C ~/finance-hack remote set-url origin git@github.com:markhryt/finance-hack.git
```

**B. GitHub CLI.**
```bash
gh auth login -p https -w    # open the URL it prints and enter the code
gh auth setup-git
```
The login is stored under `~/.config/gh`, which survives restarts, so you do this once. You need write access to `markhryt/finance-hack`. Ask Mark if pushing is denied. Never paste a token into a chat.

## 6. Claude login
```bash
cd ~/finance-hack
claude
```
It prints a sign-in URL. Open it on your laptop, sign in, and paste the code back. Once you're in, the team-sync hook prints everyone's status before each prompt. Start `claude` from `~/finance-hack` (the hook path is relative). If the hook prints nothing, `node` is not on PATH: open a new terminal or run step 3 again.

## Run the server (detached, with a preview URL)
```bash
cd ~/finance-hack/server
mkdir -p ~/logs
OP_KEY=<pick-a-secret> PORT=8080 PUBLIC_URL=$(echo "$VSCODE_PROXY_URI" | sed 's/{{port}}/8080/') setsid nohup npm start > ~/logs/server.log 2>&1 < /dev/null &
curl -s localhost:8080/health
echo "$VSCODE_PROXY_URI" | sed 's/{{port}}/8080/'     # the URL to open, and to use as PUBLIC_URL
```
- Use the printed URL, never `localhost`: your browser is not in the workspace. `PUBLIC_URL` (set by the command above, and required with `OP_KEY` or the server refuses to start) makes `/qr.svg` and `/config.json` (join URL, screen socket URL) point phones and the screen at the public URL; `/screen` redirects to `?ws=wss://<host>/ws?role=screen` by itself. Tunnel fallback if the Coder port cannot be made Public: `cloudflared tunnel --url http://localhost:8080`, then restart with `PUBLIC_URL=<the https URL it prints>`.
- By default only the workspace owner can open it. **Judges' phones need the port set to Public, and that can only be done in the Coder dashboard**: workspace page, **Open ports**, port 8080, share level **Public**, protocol HTTP. "Authenticated" still asks for a Coder login, so phones would fail. If Public is greyed out, the template caps sharing and an admin has to raise it. Test from a phone on cellular, signed out of Coder.
- Use only the subdomain URL (`8080--main--...`), not `/proxy/8080/...` paths.
- Set `OP_KEY` before sharing the port, or anyone with the link can drive `/op`.
- Stop it with `pkill -f "node src/index.ts"`. Background processes also stop when the workspace restarts, so start it again after a restart and re-check the port's share level.
- Vite or Next dev servers reject the preview hostname: add `server: { host: true, allowedHosts: ['.coder.c1.workshop.cdr.dev'] }` (Vite) or `allowedDevOrigins: ['*.coder.c1.workshop.cdr.dev']` (Next).

## Tips
- **Keys:** keep them in `~/finance-hack/.env` in the workspace (`chmod 600`, gitignored). Never commit it, never paste keys into a chat or your shell history. Do not run `env` or `printenv` on screen or in the demo video: they print `CODER_AGENT_TOKEN`.
- **Private view of a dev server:** from your laptop run `coder port-forward <workspace> --tcp 8080:8080` and open http://localhost:8080.
- **Workspaces stop on a schedule** (shown as "Stops after" on the dashboard). Only `/home/coder` survives a restart: `apt`/`sudo` installs, `/tmp` and running processes are reset. Push often. After a restart you do not need to re-run the setup script; just start the server again.
- **Laptop gets disconnected:** the server above already runs detached. For an interactive `claude` session, `sudo apt-get update && sudo apt-get install -y tmux` (reinstall after a restart), run `tmux` before `claude`, then `tmux attach` after reconnecting.
- **Resources:** 4 CPUs, ~8 GB RAM. Don't run several `npm ci`, headless-browser or build jobs at once; that has knocked a workspace offline before.
