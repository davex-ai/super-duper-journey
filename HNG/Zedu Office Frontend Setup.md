# Zedu Office frontend: beginner setup guide

This guide runs the frontend on your computer and connects it to the team's hosted Office backend. You do not need to install Docker or run the backend for this setup.

## 1. Install the tools

Install Git, VS Code, and Node.js 22 or 24. Then open PowerShell and install the project's pinned package manager:

```powershell
corepack enable
corepack prepare pnpm@10.27.0 --activate
node --version
pnpm.cmd --version
```

The pnpm version should be 10.27.0. If Corepack is unavailable or reports a permissions error, ask the team for help installing pnpm. Use pnpm for this project; do not run npm install or yarn inside the repository.

## 2. Clone the frontend

Open PowerShell in the parent folder where you want the project, then run:

```powershell
git clone https://github.com/zedu-team-neo-mando/office-zedu-fe.git
cd office-zedu-fe
git switch dev
git pull --ff-only origin dev
code .
```

If you already cloned it, open that existing folder and skip git clone. You only need one frontend folder.

## 3. Install dependencies

In VS Code, choose Terminal > New Terminal. Make sure the terminal is inside office-zedu-fe, then run:

```powershell
pnpm.cmd install --frozen-lockfile
```

The first installation may take several minutes. Keep the existing pnpm-lock.yaml.

## 4. Configure .env

Ask the team lead for the approved frontend environment settings. Do not share passwords or private keys in issues or public messages.

If .env does not exist yet, create it from the template:

```powershell
Copy-Item env.example .env
```

Do not overwrite an existing working .env. Open .env in VS Code and set these values:

```env
NEXT_PUBLIC_BASE_URL=https://api.office.groups.zedu.chat/api/v1
NEXT_PUBLIC_API_URL=https://api.office.groups.zedu.chat/api/v1
NEXT_PUBLIC_CLIENT_URL=http://localhost:3000
NEXT_PUBLIC_ASSET_PREFIX=false
```

The /api/v1 suffix is required for both API settings. Keep the remaining approved team settings, including the real NEXT_PUBLIC_CONNECT_URL WebSocket address. The template's wss://<host>/connection/websocket is a placeholder and will not work. Do not guess the WebSocket address from the API address.

OAuth, notifications and calls have their own client configuration. Ask the lead for any values needed for the feature you are working on. Never place a private key or service secret in a NEXT_PUBLIC_* variable: those values can reach the browser.

Use .env for this setup. Next.js loads .env.local and development-specific environment files with higher priority, so check for conflicting overrides if it uses the wrong backend. Preserve an existing override as a backup outside the repository rather than deleting it.

Never commit .env or credentials.

## 5. Start the frontend

```powershell
pnpm.cmd dev
```

Keep this terminal running. Open:

http://localhost:3000/auth/login

Sign in with an account that exists on the team's Office backend, select your organisation, then click Office in the sidebar.

The live Office URL looks like:

http://localhost:3000/YOUR-ORGANISATION-SLUG/office

Replace YOUR-ORGANISATION-SLUG with the organisation selected after login; it is not always your username. If your usual account is not found, ask the team whether you need to register on this backend.

For the standalone demo with sample rooms, open http://localhost:3000/office. The demo does not load your organisation's real data.

Press Ctrl+C in the terminal to stop the frontend. After changing .env, stop and run pnpm.cmd dev again, then refresh the browser.

## 6. Pick an issue and start work

Frontend issues: https://github.com/zedu-team-neo-mando/office-zedu-fe/issues

Check the comments first. Comment that you are working on the issue before starting, so two people do not pick the same task. Read AGENTS.md, CONTRIBUTING.md and the relevant Office PRD section.

From a clean dev branch:

```powershell
git switch dev
git pull --ff-only origin dev
git switch -c fix/ISSUE-NUMBER-short-description
```

Replace ISSUE-NUMBER-short-description with your issue number and a short description. Do not switch branches over unfinished work without saving it appropriately first.

Make only the changes needed for that issue. The Office UI is under src/app/office; the live organisation adapter is under src/app/(client)/[org]/_components/office.

## 7. Save your work and push to your branch

Run these commands in the VS Code terminal inside office-zedu-fe.

First, check which branch you are on and which files changed:

```powershell
git branch --show-current
git status --short
```

The branch should be the issue branch you created in step 6, such as fix/22-back-to-tower. Do not push your changes directly to dev or main.

Stage only the files you changed for your issue. Replace the example path below with a real changed file shown by git status; repeat the command for each file you want to include:

```powershell
git add "path/to/changed-file"
```

Do not stage .env, credentials or unrelated files. Review what you staged:

```powershell
git diff --cached
```

Commit your changes with a message describing your fix, then push your current issue branch:

```powershell
git commit -m "fix: describe your change"
git push -u origin HEAD
```

Replace describe your change with a short explanation of what you fixed. HEAD means your current branch, so confirm the branch name before pushing. If the commit checks fail, fix the reported problems and try again.

For later changes on the same branch, stage the changed files, create another commit, then run:

```powershell
git push
```

Your changes are now on your branch on GitHub. Share the branch link with the team and follow the team lead's instructions for opening a pull request.