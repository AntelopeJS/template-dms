<img data-illustration src="./.github/readme/starter.svg" width="100%" alt="A terminal types npx @antelopejs/core project init my-app --template dms, then cd my-app and docker compose up. The DMS reports ready, then you connect your own database from the New mockup page. Caption: Your database. Your project.">

<div align="center">

# AntelopeJS DMS template

**Start your own back office on your Postgres, MySQL/MariaDB or MongoDB database, with the AI assistant or your own coding agent.**

[AntelopeJS DMS](https://github.com/AntelopeJS/dms) · [Docs](https://dms.antelopejs.com/docs) · [Discord](https://discord.gg/g4pFt6eXqu)

<a href="https://github.com/AntelopeJS/dms"><img data-illustration alt="Star AntelopeJS DMS" src="https://img.shields.io/github/stars/AntelopeJS/dms?label=Star%20AntelopeJS%20DMS&style=for-the-badge&labelColor=000000&color=000000&logo=github"></a> <a href="https://discord.gg/g4pFt6eXqu"><img data-illustration alt="Discord" src="https://img.shields.io/badge/Discord-18181B?logo=discord&style=for-the-badge&color=000000"></a>

</div>

The starting point for your own project with [AntelopeJS DMS](https://github.com/AntelopeJS/dms). It runs the DMS and the AI assistant, and nothing else: no sample data, no demo application, no seeded database.

Want to try it on sample data first? Use [`template-dms-connect-demo`](https://github.com/AntelopeJS/template-dms-connect-demo).

## Run with Docker

You need git, Node.js 24, and Docker with Compose v2.

```bash
npx @antelopejs/core project init my-project --template dms
cd my-project
docker compose up
```

When the log prints `Local: http://localhost:3001/`, open the onboarding address from the `dms` log and create the administrator account. See [First run](#first-run). The DMS keeps its own data in the PostgreSQL that `compose.yaml` starts. The project's `.antelope` folder, uploaded files included, lives in a named Docker volume.

On Linux, the container runs as the user who owns the project folder, whatever its user id, with Docker Engine, rootless Docker and Docker Desktop alike. The files it writes into the project, such as `dist`, `antelope-lock`, `.mcp.json`, `.codex` and the pages the Builder writes under `src`, belong to you.

To run a command in the running container, pass `-u node` so it runs as that same user:

```bash
docker compose exec -u node dms pnpm add <package>
```

Without `-u node`, `docker compose exec` runs as root, and with Docker Engine the files it writes belong to root, which the DMS cannot then rewrite.

An older version of this template kept `.antelope` in the project folder. To keep the files uploaded with it, copy them into the volume once:

```bash
docker compose run --rm --no-deps -v ./.antelope/file-storage:/old:ro dms sh -c 'mkdir -p .antelope/file-storage && cp -R /old/. .antelope/file-storage/'
```

You can then delete the project's `.antelope/file-storage` folder.

The image holds its own copy of `local.Dockerfile` and the scripts under `docker/`. After you edit them, run `docker compose up --build` to use the new version.

## First run

There are no default credentials. When no administrator exists, the backend prints the address of the setup wizard at start. With Docker, it is in the `dms` log. Without Docker, it is in the `pnpm dev` terminal:

```
[DMS] No owner exists yet. To create it, open http://localhost:3001/onboarding?token=...
```

Open that address and create the administrator account. The wizard reads the setup token from the address. If you set `DMS_SETUP_TOKEN`, the log shows `<DMS_SETUP_TOKEN>` in place of the token, and you use your own value.

The wizard ends on a **ready** screen. Click **Create your first mockup** to open the **New mockup** page, where you [connect your AI](#ai-assistant) and, if you want, [your database](#connect-your-own-database).

## Connect your own database

You connect a database while you create a mockup. The **New mockup** page shows its **Database** fields once your [AI login works](#ai-assistant).

1. On the dashboard's home page, click **Create a mockup**.
2. Under **Database (optional)**, set **Draw it over** to **Connect a new database…**.
3. Pick PostgreSQL, MySQL / MariaDB, MongoDB, or RethinkDB, paste the connection URL, and click **Connect and analyse**.
4. If the form asks you to install the engine's driver, run the command it shows in the project, then click **Connect and analyse** again. With Docker, put `docker compose exec -u node dms` before the command.
5. If the account can write to the database, choose **Read only** or **Read and write**. With **Read only**, the DMS reads the schema and the rows and writes nothing.
6. The project reloads and **Draw it over** returns to **No database**. Select your connection there.
7. Describe the pages you want, then click **Create the mockup**.

The URL is saved in this project's `.env`.

Without Docker, use `localhost` as the host of a database on your machine. With Docker, the DMS runs in a container. Use `host.docker.internal` as the host to reach a database on your machine. To reach a database in another container, put it on the same Compose network and use its service name.

To try the Connect flow on a sample database first, use [`AntelopeJS/template-dms-connect-demo`](https://github.com/AntelopeJS/template-dms-connect-demo).

## Build pages

Pages start as a mockup. On the **New mockup** page, describe what you need, attach files if you have them, and click **Create the mockup**. The assistant draws the pages with real DMS blocks in the Studio. Without an AI login, the Studio gives you a prompt to copy into your own coding agent.

In the Studio, you can change the mockup yourself:

- Pin a comment on a block or on the page, then click **Resolve with AI** to have the assistant apply it.
- Open a page to add blocks from the catalog, move, duplicate, delete, and restyle them, and edit their texts.

When the mockup is right, click **Build it**, then **Start the build**. The assistant writes the pages as TypeScript in this repository, which you can edit and commit.

## Design system

`design/` holds the project's design system: the brand name and logos, the palette of each color role, the fonts, the brand vision, and the design tokens. It overrides the DMS design system and holds only the values that differ from it. The template's `design/theme.json` is empty, so the dashboard shows the DMS defaults.

Ask the assistant for your colors, logo, or fonts. It changes `design/` through the DMS design tools, and the dashboard uses the new values. Commit `design/` with your pages. [Theming and branding](https://dms.antelopejs.com/docs/extending-the-dashboard/theming-and-branding) describes the files.

## AI assistant

The assistant in the dashboard runs a coding agent in this project's folder, Claude Code or Codex, on your own subscription. Open the chat with the sparkle icon on the right edge of the dashboard, or press `Ctrl` `Shift` `K`. Its settings are under **Modules** > **Assistant**.

You connect your AI in the dashboard. While no login works, the **New mockup** page asks **Which AI do you use?** above its form. **Modules** > **Assistant** > **Settings** asks the same at any time. For Claude, run `claude setup-token` in a terminal on your machine and paste the token it prints. For Codex, click **Continue with ChatGPT**. A Claude Code or Codex login on the machine that runs the DMS is found without these steps.

To skip that step in Docker, put `CLAUDE_CODE_OAUTH_TOKEN=<the output of claude setup-token>` in a `.env` file next to `compose.yaml`, then run `docker compose up`.

The template ships `.mcp.json` and `.codex/config.toml`, the files the first start in development writes, so Claude Code and Codex sessions you open in the project reach the same DMS tools. They hold only a relative path to a launcher under `node_modules`, with no machine path and no secret. With Docker, `docker compose up` puts a launcher at that path on your machine, and it runs the one in the `dms` container, so these sessions reach the DMS tools while the containers run. After the `dms` container restarts, reconnect to the `dms` server. [MCP server](https://dms.antelopejs.com/docs/ai-and-claude-code/mcp-server) explains them.

<a href="https://github.com/AntelopeJS/dms"><img data-illustration src="./.github/readme/star-strip.svg" width="100%" alt="A star helps other developers find AntelopeJS DMS."></a>

## More

<details>
<summary><b>Run without Docker</b></summary>

### Run without Docker

You need git, Node.js 24, pnpm 10.34.10, and a PostgreSQL 16 or later server. The DMS keeps its own data in that PostgreSQL.

- Node.js 24 is the version in `.nvmrc`.
- pnpm 10.34.10 is the version that `packageManager` in `package.json` pins. Node.js 24 includes corepack, and `corepack enable` makes the `pnpm` command use that version.

Create the project and install its packages. The template's init skips the install:

```bash
corepack enable
npx @antelopejs/core project init my-project --template dms --yes
cd my-project
pnpm install
```

If you have no PostgreSQL on `localhost:5432` with the user `postgres`, password `postgres` and a `dms` database, start one. This is the only container you need:

```bash
docker run -d --name dms-postgres -p 127.0.0.1:5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=dms -v dms-postgres:/var/lib/postgresql postgres:18
```

If your PostgreSQL listens elsewhere, set `DATABASE_URL` when you start the backend, for example `DATABASE_URL=postgres://me:secret@localhost:5433/dms pnpm dev`.

Run the backend and the dashboard in two terminals. In the first terminal, start the backend:

```bash
pnpm dev
```

Wait until the log prints `Constructed modules`. In the second terminal, start the dashboard:

```bash
pnpm frontend:dev
```

When the log prints `Local: http://localhost:3001/`, open the onboarding address from the `pnpm dev` terminal and create the administrator account. See [First run](#first-run). Press `Ctrl` `C` in each terminal to stop. Your data stays in PostgreSQL.

</details>

<details>
<summary><b>Module locks</b></summary>

### Module locks

`antelope-lock/` holds the lockfile each AntelopeJS module in `antelope.config.ts` installed its dependencies from. Every start replays them, so every machine installs the same versions. Commit it with `antelope.config.ts`. `ajs project modules update` resolves the modules again and rewrites it.

</details>

<details>
<summary><b>Run on AntelopeJS Cloud</b></summary>

### Run on AntelopeJS Cloud

AntelopeJS Cloud builds its own DMS development image for a development environment. For production, it builds the backend with its AntelopeJS recipe and the dashboard from `frontend.Dockerfile`. A repository with a `dev.Dockerfile` builds its development environment from that file instead. `local.Dockerfile` serves `docker compose` only. Read the production variables under "Run in production".

`antelope.config.ts` reads these variables, which the development environment sets:

- `ANTELOPE_CLOUD_SECRET_KEY`, the Cloud module's `secretKey`, at least 32 characters. Without it the module stays off and the dashboard shows no Cloud page.
- `ANTELOPE_CLOUD_API_URL`, the Cloud API's origin.
- `ANTELOPE_CLOUD_TOKEN` and `ANTELOPE_CLOUD_PROJECT_ID`, the environment's token and its project. Set both or neither.

</details>

<details>
<summary><b>Run in production</b></summary>

### Run in production

A production deployment runs two processes, and the image `frontend.Dockerfile` builds holds both:

- The dashboard is the image's default command, `ajs-dms start`, on port 3001.
- The backend is `./node_modules/.bin/ajs project start`, on port 5010.

In production, the backend refuses to start until you set these secrets, each to a long random value:

- `JWT_SECRET` signs the dashboard's session tokens.
- `AUTH_JWT_SECRET` signs the tokens of the `auth-jwt` module. It needs at least 32 bytes, such as the output of `openssl rand -base64 48`.
- `DMS_HTML_RENDER_SECRET` signs the backend's calls to the dashboard's HTML renderer. The dashboard needs the same value.

It also needs these three addresses:

- `DATABASE_URL`, the PostgreSQL 16 or later that holds the DMS's own data, such as `postgres://me:secret@db.example.com:5432/dms`. Without it, the backend looks for one on `localhost:5432`.
- `DMS_CLIENT_BASE_URL`, the dashboard's public origin.
- `API_PUBLIC_BASE_URL`, the API's public origin.

Set `DMS_SETUP_TOKEN` on the backend to a random value of at least 16 characters. It is the token in the setup address that creates the first administrator. In production the log never shows it, so without this variable you cannot create that account.

The backend stores uploaded files on its own disk. Set `FILE_STORAGE_PATH` to a folder on a persistent disk that the `node` user can write to, or a new container starts without the files.

The dashboard does not start without these two variables:

- `DMS_API_BASE_URL`, the address where it reaches the backend.
- `DMS_SESSION_SECRET`, at least 32 characters, which signs its sessions. Keep the same value across restarts.

Give the dashboard the backend's `DMS_CLIENT_BASE_URL` too. Without it, the e-mails leave out your project's logo.

Give the dashboard `DMS_OAUTH_RELAY_SECRET`, even if you use no login provider. Without it, sign-in with GitHub or Google fails, and a user who changes their password or signs out their other sessions is signed out too. Compute it from the backend's `JWT_SECRET`, and again each time you change that secret:

```bash
JWT_SECRET="<the backend's JWT_SECRET>" node -p "require('node:crypto').createHmac('sha256', process.env.JWT_SECRET).update('oauth-relay').digest('hex')"
```

If your platform overwrites one header with the visitor's address on every request, give `DMS_CLIENT_IP_HEADER` that header's name on both the backend and the dashboard. AntelopeJS Cloud sets it to `X-Client-IP` on both. With the variable on the backend alone, all visitors share the dashboard's address, and 50 failed sign-ins by anyone block sign-in from every new device for up to 15 minutes. Set the variable only when nothing can reach the backend or the dashboard without passing through the platform. Otherwise a visitor can choose the address that the DMS records.

If your platform has no such header, add `trustedProxies: 1` to `auth` in the `dms` entry of `antelope.config.ts`, and let only the dashboard reach the API. The backend then reads the visitor's address from the dashboard instead of counting all visitors as one. The 1 stands for the dashboard. On the dashboard, set `DMS_TRUSTED_PROXY_HOPS` to the exact number of proxies in front of it, 1 for a single proxy. Without it, every sign-in behind an HTTPS proxy answers `403` with `missing or untrusted Origin header`. [Client address behind proxies](https://dms.antelopejs.com/docs/shipping/configuration#client-address-behind-proxies) covers other setups. Write `trustedProxies` in the file, because the DMS counts a value from an environment variable as 0.

Behind Cloudflare, set `DMS_COUNTRY_HEADER=CF-IPCountry` on the dashboard, so that a sign-in from a new country sends an alert. The dashboard passes the country on only if you also set `DMS_CLIENT_IP_HEADER` or `DMS_TRUSTED_PROXY_HOPS` there.

Set `SMTP_HOST` to your SMTP server to send e-mail, and `SMTP_FROM` to the address the e-mails come from, since a message without a sender is refused. Add `SMTP_PORT` (587 by default), `SMTP_USER` and `SMTP_PASSWORD` where the server needs them. Without `SMTP_HOST`, every e-mail goes to a temporary [Ethereal](https://ethereal.email) test mailbox and reaches no recipient, as in development, and each production start warns about it. If you replace the `nodemailer` module with another provider, remove that warning from `src/index.ts`.

`DMS_BOOTSTRAP_SECRET` maps to the backend's `frontend.bootstrapSecret`. A dashboard that runs apart from the backend, such as `frontend.Dockerfile` in production, sends it to fetch the backend's manifest, and the backend refuses the request without it. Give the dashboard and the backend the same value. Local development reads it from `.antelope/dms-dev.json`, so it needs no variable.

On AntelopeJS Cloud, the production image takes the same Cloud variables as the development one: `ANTELOPE_CLOUD_SECRET_KEY` (at least 32 characters; without it the Cloud module stays off), `ANTELOPE_CLOUD_API_URL`, and `ANTELOPE_CLOUD_TOKEN` with `ANTELOPE_CLOUD_PROJECT_ID` (set both or neither).

</details>

## Documentation

- [DMS documentation](https://dms.antelopejs.com/docs)
- [AntelopeJS framework](https://github.com/AntelopeJS/antelopejs)
- [Discord](https://discord.gg/g4pFt6eXqu)

## Licence

[Apache-2.0](LICENSE)
