# Launch kit (drafts, never auto-posted)

Each block is a draft for a human to review and post by hand.

## One-line description

SQL X-Ray: see what a database does with your query, from tokens to the plan, and how many rows an index saves.

## Short post (English)

I built SQL X-Ray, an open-source page that shows what happens inside a database when you run a query: tokens, syntax tree, plan, and the rows read at each step. Turn the index on and off and watch the row count change. Live: https://evo-dev-solutions.netlify.app/sql-xray/ Code: https://github.com/evo-dev-solutions/sql-xray

## Short post (French)

J'ai publié SQL X-Ray, une page open source qui montre ce qui se passe dans une base de données quand on exécute une requête : jetons, arbre syntaxique, plan, et lignes lues à chaque étape. Activez et désactivez l'index pour voir le nombre de lignes changer. En ligne : https://evo-dev-solutions.netlify.app/sql-xray/ Code : https://github.com/evo-dev-solutions/sql-xray

## Talking points

- A real tokenizer, parser and executor in a few hundred lines, with unit tests.
- The index step shows why a lookup reads fewer rows than a scan.
- Honest about the scope: one table, equality indexes only.
