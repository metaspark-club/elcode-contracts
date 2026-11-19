# elcode-contracts — agent instructions

This repository is part of **ELCODE Marketing Intelligence**. The rules, plans and task state live in the **planning repository**, `ELCODE-org/elcode-marketing-intelligence`. Locally it's the parent folder of this checkout (`../`).

## Read first

1. `../AGENTS.md`: the shared rules (reading order, permission, git, finishing a task).
2. `../.agents/project-context.md`: what the product is and the boundaries that shape every change.
3. When working on a task: `../.agents/progress.md`, the brief `../.agents/tasks/MI-XXX.md`, `../.agents/architecture-rules.md` and `../.agents/engineering-standards.md`.

If the planning repo isn't next to this checkout, clone it as the parent folder before starting a task. Don't work from memory of the rules.

## This repository

- **Purpose:** the shared contracts: JSON Schemas, fixtures, generated TypeScript types and Python models, published as `@elcode-org/contracts`.
- **Owner:** Abdo. AI formats are reviewed by the AI team.
- **Runtime:** Node 24 LTS, pnpm, Python 3.12 for the Python models.

## Commands

| Command             | What it does                                       |
| ------------------- | -------------------------------------------------- |
| `pnpm install`      | Install dependencies                               |
| `pnpm py:setup`     | Create `.venv` with the pinned Python tools        |
| `pnpm generate`     | Regenerate `generated/` (must leave no diff in CI) |
| `pnpm schemas:lock` | Record the hash of new schema versions             |
| `pnpm lint`         | ESLint and Prettier                                |
| `pnpm typecheck`    | Type-check                                         |
| `pnpm test`         | TypeScript tests                                   |
| `pnpm py:test`      | Python tests against the installed package         |
| `pnpm build`        | Build the package                                  |

## Repository-specific rules

- Never edit `generated/` by hand. Change the schema or the generator, then run `pnpm generate`.
- Every schema change increases its `x-schema-version`, and that of every schema referring to it, adds fixtures (one valid, one invalid at least) and runs `pnpm schemas:lock`. Never edit an existing entry in `schema-versions.lock.json`.
- One file per shape in `schemas/`. Refer to other files by name; no inner `$defs`.
- Every invalid fixture must fail in both TypeScript (Ajv) and Python (Pydantic). If Pydantic can't express a rule, reshape the schema (for example with `oneOf`) or document it as a semantic rule instead.
- Breaking changes are major releases. Publishing a release needs the user's permission.

Task state and handoffs are never written in this repository. They go in the planning repo on the same `task/MI-XXX-…` branch.
