# Changelog

## 1.0.0

- First public release: a tokenizer, parser, planner and executor for SELECT with WHERE (AND), ORDER BY and LIMIT.
- Plan stages with rows in and out; an index on `country` changes a full scan into an index lookup.
- English and French interface, with a French switch and a saved choice.
- Unit tests for the tokenizer, parser, executor and translations; browser tests for the main flows.
