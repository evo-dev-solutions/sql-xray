# SQL X-Ray

[![CI](https://github.com/evo-dev-solutions/sql-xray/actions/workflows/ci.yml/badge.svg)](https://github.com/evo-dev-solutions/sql-xray/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](tsconfig.json)
[![Zero runtime dependencies](https://img.shields.io/badge/runtime%20dependencies-0-brightgreen.svg)](package.json)

**SQL X-Ray shows what a database does with one query.** Type a SELECT, and see the tokens, the syntax tree, the plan (full scan or index lookup, filter, sort, limit) and the rows read and returned at each step. Turn the index on and off to see how many rows the database has to touch.

> A small teaching engine on a sample table of 12 cities. Real databases are far more complex; the steps here are simplified.

Live demo: <https://evo-dev-solutions.netlify.app/sql-xray/> (English by default, French via the **FR** button or `?lang=fr`).

![SQL X-Ray in English](docs/screenshots/desktop.png)

![SQL X-Ray in French](docs/screenshots/desktop-fr.png)

## Supported SQL

`SELECT` a list of columns or `*` `FROM` one table, with `WHERE` conditions joined by `AND` (`=`, `!=`, `<`, `<=`, `>`, `>=`), `ORDER BY` one column (`ASC` or `DESC`) and `LIMIT n`. Strings use single quotes.

## Quick start

```bash
npm install
npm run dev        # watch build into dist/
npm run build      # production build
npm test           # unit tests (node:test)
npm run test:e2e   # browser tests (Playwright; set CHROME_PATH to use a local Chrome)
npm run check      # typecheck, lint, unit tests, build, e2e
```

## Design

| Part      | File                         | Notes                                                                      |
| --------- | ---------------------------- | -------------------------------------------------------------------------- |
| Engine    | `src/engine.ts`              | tokenizer, parser, planner and executor; each stage counts rows in and out |
| Examples  | `src/examples.ts`            | three queries that show the index, sorting and limits                      |
| Interface | `src/main.ts`, `src/i18n.ts` | all text set with `textContent`; the stage list is built from the plan     |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the pipeline and the test plan.

## Limits

- One table, no joins, no grouping, no subqueries, no writes.
- The only index is on `country`, and it serves equality conditions only.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and run `npm run check` first. Security reports: see [SECURITY.md](SECURITY.md).

## Licence

MIT. See [LICENSE](LICENSE).

Open source by Evo Dev Solutions: Engineering the extraordinary.
