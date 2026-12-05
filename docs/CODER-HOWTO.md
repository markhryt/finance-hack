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

bash ~/finance-hack/docs/coder-setup.sh
```
It installs Node 22, npm, pnpm, the GitHub CLI and Claude Code, and pulls the repo. You can run it again safely.

## 4. Check it
```bash
source ~/.bashrc
node -v        # v22.x
claude --version
```

## 5. GitHub login (needed to push)
This Coder server is not linked to GitHub, so `git push` fails until you do this once:
```bash
gh auth login        # GitHub.com, HTTPS, "Login with a web browser"; open the URL and enter the code
gh auth setup-git
```
You need write access to `markhryt/finance-hack`. Ask Mark if pushing is denied.

## 6. Claude login
```bash
cd ~/finance-hack
claude
```
It prints a sign-in URL. Open it on your laptop, sign in, and paste the code back. Once you're in, the team-sync hook prints everyone's status before each prompt. If it doesn't, Node is missing: run step 3 again.

## Tips
- **Keys:** keep them in `~/finance-hack/.env` in the workspace. That file is gitignored. Never commit it.
- **Viewing a dev server** (e.g. port 3000): click the port on the workspace page, or from your laptop run `coder port-forward <workspace> --tcp 3000:3000` and open http://localhost:3000.
- **Workspaces stop on a schedule** (shown as "Stops after" on the dashboard). Only the home folder survives a restart, and packages installed with `apt` may be lost. Push often; after a restart, run step 3 again.
- **Laptop gets disconnected:** run `tmux` (`sudo apt-get install -y tmux`) before `claude`, then `tmux attach` after reconnecting.
- **Resources:** 4 CPUs, ~8 GB RAM, 125 GB disk. Fine for Node and Next.js, so don't run many big builds at once.
