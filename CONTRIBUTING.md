# Contributing to SQL X-Ray

Thanks for helping. Keep the project small, readable and dependency-free at runtime.

## Before you open a pull request

1. Run `npm ci` then `npm run check`.
2. Run `npm run format` (Prettier 3.8.1).
3. Keep text in both languages: every key in `src/strings.ts` must exist in `en` and `fr`.
4. New SQL syntax goes in `src/engine.ts` with a parser test and an executor test, and the supported list in the README must be updated.
