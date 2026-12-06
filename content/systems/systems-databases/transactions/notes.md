---
id: transactions
version: 1
---

# Transactions and isolation

A transaction groups several reads and writes into one unit that either happens completely or not at all, and that behaves
sensibly when other transactions run at the same time. Interviewers ask what ACID means, which anomalies each isolation level
allows, and how you would stop two users from overwriting each other's changes.

## ACID, one letter at a time

- **Atomicity**: all of the transaction's changes are applied, or none are. A transfer that debits one account and crashes
  before crediting the other is rolled back. (Implemented with a log of changes that can be undone or redone.)
- **Consistency**: the transaction moves the database from one valid state to another, respecting constraints (foreign keys,
  `CHECK balance >= 0`). This is partly the application's job.
- **Isolation**: concurrent transactions don't see each other's half-done work; how strictly is set by the isolation level.
- **Durability**: once committed, changes survive crashes (the commit waits until the log is safely on disk).

## The anomalies

| Anomaly                 | What happens                                                                                                      |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Dirty read**          | T1 reads a value T2 wrote but hasn't committed; T2 rolls back, so T1 used data that never existed                 |
| **Non-repeatable read** | T1 reads a row twice and gets different values because T2 updated and committed in between                        |
| **Phantom**             | T1 runs the same range query twice and new rows appear, inserted and committed by T2                              |
| **Lost update**         | T1 and T2 both read a value, both compute a new one, both write; one write silently overwrites the other          |
| **Write skew**          | Two transactions each check a condition over several rows, then update different rows, together breaking the rule |

## Isolation levels

| Level            | Dirty read | Non-repeatable read | Phantom                    |
| ---------------- | ---------- | ------------------- | -------------------------- |
| Read uncommitted | Possible   | Possible            | Possible                   |
| Read committed   | Prevented  | Possible            | Possible                   |
| Repeatable read  | Prevented  | Prevented           | Possible (in the standard) |
| Serializable     | Prevented  | Prevented           | Prevented                  |

**Serializable** means the result equals **some** one-at-a-time order of the transactions, ruling out every anomaly, including
lost updates and write skew. It costs throughput (more waiting or more aborted transactions to retry). Many databases default to
**read committed**; real engines differ in details, so in an interview say which guarantees you rely on.

## How databases implement isolation

- **Locking**: transactions lock rows they read (shared locks) or write (exclusive locks) and hold them until commit
  (two-phase locking). Correct, but readers and writers block each other and deadlocks occur (the database detects them and aborts
  one transaction).
- **MVCC** (multi-version concurrency control): writers create new **versions** of rows instead of overwriting; each transaction
  reads a consistent **snapshot** as of its start. Readers never block writers and vice versa. Snapshot isolation still allows
  write skew unless the database adds extra checks for serializability.

## Preventing lost updates

A classic: two admins edit the same product page.

- **Atomic updates**: `UPDATE stock SET qty = qty - 1 WHERE id = 7 AND qty > 0` does the read and the write in one statement.
- **Pessimistic locking**: `SELECT ... FOR UPDATE` locks the row so the second editor waits.
- **Optimistic concurrency** with a version column:

```sql
-- read: SELECT title, version FROM pages WHERE id = 7;   -- version = 12
UPDATE pages SET title = 'New title', version = version + 1
WHERE id = 7 AND version = 12;
-- 0 rows updated means someone else saved first: reload and retry (or show a conflict)
```

Optimistic concurrency suits low-contention data and long user think-times (no locks held while a person edits); pessimistic
locking suits short, high-contention transactions.

> [!question]- Two doctors on call each check "at least one other doctor is on call" and then take themselves off. Both succeed. Which anomaly is this?
> Write skew: each read the same rows, then updated different rows, together breaking the rule. Serializable isolation (or locking
> the rows read) prevents it.

## Key takeaways

- Atomicity (all or nothing), consistency (constraints hold), isolation (no half-done visibility), durability (committed survives).
- Dirty reads, non-repeatable reads, phantoms, lost updates and write skew are the anomalies to know.
- Read committed stops dirty reads; repeatable read also stops non-repeatable reads; serializable stops everything.
- Locking blocks; MVCC gives snapshot reads without blocking.
- Prevent lost updates with atomic updates, SELECT … FOR UPDATE, or a version column (optimistic concurrency).
