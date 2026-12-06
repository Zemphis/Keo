---
id: sql-basics
version: 1
---

# Relational databases and SQL

Relational databases store data in **tables** with fixed columns, link tables through keys, and answer questions with SQL.
Interviews ask you to write short queries, predict what a query returns, and explain joins and grouping. All examples here
use two small tables from a neighbourhood bakery.

## Tables and keys

`products`

| id  | name      | category | price |
| --- | --------- | -------- | ----- |
| 1   | Sourdough | bread    | 6     |
| 2   | Rye       | bread    | 5     |
| 3   | Croissant | pastry   | 3     |
| 4   | Eclair    | pastry   | 4     |

`orders`

| id  | product_id | qty |
| --- | ---------- | --- |
| 10  | 1          | 2   |
| 11  | 3          | 5   |
| 12  | 1          | 1   |
| 13  | 9          | 1   |

- A **primary key** (`products.id`) uniquely identifies each row.
- A **foreign key** (`orders.product_id`) refers to a primary key in another table. Order 13 refers to product 9, which doesn't
  exist; a real database would reject it if the foreign key were enforced, but it's here to show how joins treat it.

## Filtering and sorting

```sql
SELECT name, price
FROM products
WHERE category = 'pastry' AND price < 4
ORDER BY price DESC;
```

Returns one row: `Croissant, 3`. `WHERE` filters rows before anything else; `ORDER BY` sorts the result (`DESC` for
descending); `LIMIT n` keeps the first `n`.

## Grouping and aggregates

```sql
SELECT category, COUNT(*) AS items, AVG(price) AS avg_price
FROM products
GROUP BY category
HAVING COUNT(*) >= 2;
```

| category | items | avg_price |
| -------- | ----- | --------- |
| bread    | 2     | 5.5       |
| pastry   | 2     | 3.5       |

`GROUP BY` collapses rows with equal values into one row per group; aggregates (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`) summarise
each group. `WHERE` filters **rows before** grouping; `HAVING` filters **groups after**. Every selected column must be either
grouped or aggregated.

Logical order of evaluation: `FROM` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY` → `LIMIT`.

## Joins

An **inner join** keeps only pairs of rows that match:

```sql
SELECT o.id, p.name, o.qty
FROM orders o
JOIN products p ON p.id = o.product_id;
```

| id  | name      | qty |
| --- | --------- | --- |
| 10  | Sourdough | 2   |
| 11  | Croissant | 5   |
| 12  | Sourdough | 1   |

Order 13 disappears (no product 9), and products never ordered don't appear.

A **left join** keeps every row of the left table, filling the right side with `NULL` when nothing matches:

```sql
SELECT p.name, o.id
FROM products p
LEFT JOIN orders o ON o.product_id = p.id;
```

This returns Sourdough twice (orders 10 and 12), Croissant with 11, and Rye and Eclair with `NULL`. Adding
`WHERE o.id IS NULL` finds products **never ordered**, a classic interview query.

A **cross join** pairs every row with every row: 4 products × 4 orders = 16 rows. It's rarely what you want; an accidental
one (a forgotten join condition) is a common bug.

## Subqueries vs joins

```sql
SELECT name FROM products
WHERE id IN (SELECT product_id FROM orders WHERE qty >= 2);
```

returns Sourdough and Croissant. The same can be written as a join with `DISTINCT`. Use whichever reads more clearly; modern
databases often plan both the same way. `EXISTS` is a good fit for "has at least one matching row".

## NULL

`NULL` means unknown. Any comparison with it is unknown, so `WHERE x = NULL` matches nothing: use `IS NULL`. `COUNT(*)` counts
rows; `COUNT(column)` skips `NULL`s.

> [!question]- What does SELECT SUM(qty) FROM orders WHERE product_id = 1 return?
> 3: orders 10 and 12 have quantities 2 and 1.

## Key takeaways

- Primary keys identify rows; foreign keys reference them from other tables.
- WHERE filters rows, GROUP BY forms groups, HAVING filters groups, ORDER BY sorts, LIMIT trims.
- Inner joins keep matches only; left joins keep every left row with NULLs; LEFT JOIN … IS NULL finds rows with no match.
- A cross join multiplies row counts; a forgotten join condition creates one.
- Compare with NULL using IS NULL; COUNT(column) ignores NULLs.
