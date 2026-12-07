---
id: nosql
version: 1
---

# NoSQL data stores

"NoSQL" covers several families of databases that drop parts of the relational model (fixed schemas, joins, multi-row
transactions) in exchange for simpler scaling, flexible data or a model that fits a particular access pattern better. In a
design interview the question isn't "SQL or NoSQL?" in the abstract; it's "what are the access patterns, and which store serves
them best?"

## The four main families

| Family          | Data model                                                       | Good at                                                         | Typical uses                                    |
| --------------- | ---------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------- |
| **Key-value**   | A key maps to an opaque value                                    | Very fast get/put by key, easy to partition                     | Caches, sessions, feature flags, shopping carts |
| **Document**    | A key maps to a JSON-like document with nested fields, queryable | Self-contained records read and written whole, evolving schemas | Product catalogues, user profiles, content      |
| **Wide-column** | Rows keyed by a partition key, with many sorted columns per row  | Huge write volume, range scans within a partition               | Time series, event logs, messaging history      |
| **Graph**       | Nodes and edges with properties                                  | Traversing relationships many hops deep                         | Social graphs, recommendations, fraud rings     |

## Key-value

The simplest model: `get(key)`, `put(key, value)`, `delete(key)`. Because every operation names one key, the data spreads
across machines by hashing the key, and throughput scales almost linearly. The store doesn't understand the value, so you can't
query "all carts containing product 7".

## Document

A document groups data that's read together:

```json
{ "id": "p-381", "name": "Trail shoe", "price": 89, "sizes": [40, 41, 42], "specs": { "weight_g": 280, "drop_mm": 6 } }
```

One read fetches the whole product, with no joins. Documents in a collection can have different fields, so the schema can
evolve without migrations (but the application must handle old shapes). Relationships between documents are weak: you either
**embed** (copy related data inside) or **reference** (store ids and fetch separately).

## Wide-column

Data is organised by a **partition key** (which machine) and a **clustering key** (sort order within the partition), such as
`(chat_id, message_time)`. Reading "the latest 50 messages in chat 42" is one sequential read from one partition. Writes are
appended to logs and merged later, so write throughput is very high. You design tables **per query**; a new query often means a
new table with the same data organised differently.

## Graph

When the question is about paths ("friends of friends who like X", "is this account within three transfers of a known fraudster?"),
a graph store follows edges directly instead of repeated self-joins.

## What you give up

- **Joins**: combine data in the application, or denormalize.
- **Multi-row (or multi-document) transactions**: often limited to one key or one partition.
- **Ad-hoc queries**: efficient queries are the ones the data layout was designed for; anything else may scan everything.
- **Strong consistency** in some stores, which default to eventual consistency across replicas.

## Choosing by access pattern

| Signal                                                                                              | Lean towards |
| --------------------------------------------------------------------------------------------------- | ------------ |
| Complex relationships, ad-hoc reporting, transactions across entities (orders, payments, inventory) | Relational   |
| Every access is by a key, extreme throughput                                                        | Key-value    |
| Records read and written whole, varied or evolving shape                                            | Document     |
| Huge append-heavy data read by partition and time range                                             | Wide-column  |
| Queries about multi-hop relationships                                                               | Graph        |

Many systems use several: relational for orders and payments, a key-value cache in front, wide-column for event history, a search
index for text. Name the access patterns first, then pick the store for each.

> [!question]- Store the last 30 days of temperature readings from a million sensors, read per sensor by time range. Which family?
> Wide-column: partition by sensor id, cluster by timestamp, so each range read is sequential within one partition and writes
> scale out.

## Key takeaways

- Key-value: get/put by key, scales easily, no queries on the value.
- Document: whole records with nested fields, flexible schema, embed or reference related data.
- Wide-column: partition key plus clustering key, high write throughput, one table per query.
- Graph: multi-hop relationship queries.
- NoSQL gives up joins, broad transactions and ad-hoc queries; choose by access patterns, and mix stores when needed.
