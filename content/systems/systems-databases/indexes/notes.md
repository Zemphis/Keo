---
id: indexes
version: 1
---

# Indexes

Without an index, finding rows that match a condition means reading the whole table. An index is a separate, sorted
structure that points from column values to rows, turning a full scan into a quick lookup. Choosing indexes for given queries
is one of the most practical database skills an interviewer can test.

## What an index is

Most indexes are **B-trees** (strictly B+ trees): balanced, very wide search trees whose nodes are disk pages holding hundreds
of keys. A table of a billion rows needs only about four or five levels, so a lookup reads a handful of pages instead of
millions. Leaves are linked in key order, so **range queries** (`BETWEEN`, `>`, `ORDER BY`) walk them sequentially.

**Hash indexes** map a value to its rows in $O(1)$ but support only equality lookups, not ranges or sorting.

| Query                              | Full scan       | B-tree index                  |
| ---------------------------------- | --------------- | ----------------------------- |
| `WHERE email = 'x'`                | $O(n)$          | $O(\log n)$                   |
| `WHERE created_at BETWEEN a AND b` | $O(n)$          | $O(\log n + k)$ for k results |
| `ORDER BY created_at LIMIT 10`     | Sort everything | Read the first 10 entries     |

## Composite indexes and the leftmost-prefix rule

An index on `(country, city, signup_date)` is sorted by country, then city within a country, then date within a city, like a
phone book sorted by surname and then first name. It can serve:

- `WHERE country = 'NZ'`;
- `WHERE country = 'NZ' AND city = 'Napier'`;
- `WHERE country = 'NZ' AND city = 'Napier' AND signup_date > '2026-01-01'`.

It can't efficiently serve `WHERE city = 'Napier'` alone: Napier entries are scattered across every country. Only a **leftmost
prefix** of the columns can be used. Put **equality** columns first and the **range** column last: after a range condition, the
remaining columns are no longer in sorted order.

## Covering indexes

If the index contains **every column the query needs**, the database answers from the index alone without visiting the table
rows. An index on `(user_id, created_at, total)` covers `SELECT created_at, total FROM orders WHERE user_id = 5`. That avoids
one random read per result row, often the biggest saving of all.

## The costs

- **Slower writes**: every insert, update of an indexed column, and delete must update each index.
- **Storage**: each index is another copy of some columns.
- **More choices for the planner**, and occasionally a bad one.

So index what queries actually need, not every column.

## When an index isn't used

- **Functions on the column**: `WHERE LOWER(email) = 'x'` can't use an index on `email` (index the expression instead, if the
  database supports it).
- **Leading wildcard**: `LIKE '%son'` can't use sorted order; `LIKE 'son%'` can.
- **Low selectivity**: if a condition matches a large fraction of rows (say `status = 'active'` for 90% of them), scanning the table
  is cheaper than jumping back and forth through the index.
- **Not a leftmost prefix** of a composite index.
- **Type mismatches**: comparing a text column to a number may force a conversion on every row.

## Reading a slow query

1. Run the database's `EXPLAIN` to see the plan: is there a full table scan? How many rows are examined?
2. Look at the `WHERE`, `JOIN` and `ORDER BY` columns.
3. Build an index with equality columns first, then the range or sort column, and consider adding selected columns to cover the
   query.
4. Re-check the plan and measure.

> [!question]- Queries filter on status = 'shipped' AND shipped_at > some date. Index (status, shipped_at) or (shipped_at, status)?
> (status, shipped_at): the equality column first lets the index jump to "shipped" and then range-scan by date.

## Key takeaways

- B-tree indexes make lookups O(log n) and support ranges and ordering; hash indexes do equality only.
- Composite indexes serve leftmost prefixes; put equality columns first, the range column last.
- Covering indexes answer queries without touching the table.
- Indexes slow writes and use storage; add them for real queries.
- Functions on columns, leading wildcards, low selectivity and wrong column order prevent index use.
