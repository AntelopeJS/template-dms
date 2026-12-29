<!-- antelopejs-guardrails:start -->
<!-- Managed by @antelopejs/tooling-configs. `antelopejs-sync` rewrites everything between these markers; write repository-specific guidance outside them. -->

## Guardrails

Lint with `oxlint` and format with `oxfmt`; both read the configs at the repository root. Fix every finding: no rule warns.

### Comments

Say it in code: a constraint in a type, a lint rule or a test, a public item's contract in TSDoc. Other comments are lint directives naming their rules, `@ts-expect-error <reason>`, `SAFETY: <reason>` above a type assertion, and license or tool directives. A reason states what the code does now.

### Tests

Each test names the wrong implementation it fails on, or is deleted. Drive behaviour through the public interface. An invariant over many files is a lint rule.

### Review

No tool checks these:

- A type guard checks the nested elements and values it claims.
- A no-upward import rule rejects same-tier peers; probe it with an import.
- A finding only an evasion or a patched internal can trigger goes under Attention and never blocks.

<!-- antelopejs-guardrails:end -->

## DMS skills

- The skills of the project's AntelopeJS packages sync on `pnpm install` (the `postinstall` script runs `agent-skills sync`) into `.claude/skills` and `.agents/skills`. `pnpm dev` syncs again once the modules are installed, which adds the skills of the other modules (from `.antelope/cache`). In a project created before this, run `/antelopejs:sync-skills` once.
- With Docker, the skills of the modules in `.antelope/cache`, the `dms` skill among them, open on your machine after `docker compose exec -T -u node dms pnpm exec agent-skills sync`, run once the dashboard is up (a restart of `dms` syncs them too). The skills of the packages in `node_modules`, such as `core-*` and `dms-frontend`, are links into a Docker volume, so they are broken on your machine. Read one in the running container: `docker compose exec -T -u node dms cat .agents/skills/dms-frontend/SKILL.md`. Do not run `pnpm install` on your machine while the container runs, because that unmounts the volume from it.
- Start with the `dms` skill, and follow `dms-best-practices` for every page.

## Frontend layer

`frontend-vue/` holds the project's own Vue: components, pages, and plugins. `pnpm run lint:design` checks it against the DMS design system. `pnpm run lint` runs `lint:design` and `lint:suppressions` too.

The check fails on a raw HTML control, a hard-coded colour, a CSS variable the design does not name, or a size off the type, spacing, radius, or shadow scale. Each message names the atom or token to use instead. After you write or change a file in `frontend-vue/`, run `pnpm run lint:design` and fix every finding.

To change a colour, font, radius, spacing, or shadow, edit `design/` or call the `design_*` tools (`design_get`, `design_update`). Never change one through a class, `app.config.ts`, or a stylesheet.

A design-lint finding is fixed, never recorded: no `eslint-suppressions.json` exists in this repository, and `pnpm run lint:suppressions` (`dms-no-suppressions`) fails when one does. Never run `eslint --suppress-all` or `--prune-suppressions`, and never add an `eslint-disable` for a `dms/*` rule.
