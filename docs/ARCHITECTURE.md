# Architecture

## Pipeline

```
SQL text ──tokenize──▶ tokens ──parse──▶ syntax tree ──execute──▶ plan (stages with row counts) ──▶ result rows
```

- **Tokenizer**: words, numbers, single-quoted strings, comparison operators, `,` `;` `*`.
- **Parser**: recursive descent over the tokens. It reports `expected …` at the first unexpected token.
- **Executor**: checks table and column names, then runs the stages in order. Each stage records the rows it received and the rows it passed on.

## Access path

If a condition is an equality on an indexed column, the first stage is an **index lookup**: it reads only the matching rows, so its output is the number of matches. Otherwise it is a **full scan**, which reads every row. The other conditions become filter stages. The stages are then sort, limit and projection.

## Tests

| Layer        | What it checks                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit: engine | tokens, a full parse, syntax errors reported, full scan rows, index lookup rows, same result with and without the index, sort and limit, unknown names |
| Unit: i18n   | equal dictionary keys, every translation non-empty                                                                                                     |
| E2E          | boot with no errors, an example switching between index lookup and full scan, syntax error display, French switch                                      |

## Risks

- The subset is small on purpose. A real planner chooses between many access paths; this one has one rule.
