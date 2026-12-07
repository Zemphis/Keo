---
id: normalization
version: 1
---

# Normalization and denormalization

Normalization organises tables so each fact is stored **once**. That prevents the data from contradicting itself. At scale,
teams sometimes copy data on purpose (denormalize) to make reads faster. Interviews ask you to spot redundancy, name the
normal forms in plain terms and argue the trade-off.

## The problem: one big table

A gym stores all its class bookings in one table:

| booking_id | member_email | member_name | class_id | class_title | trainer | trainer_phone |
| ---------- | ------------ | ----------- | -------- | ----------- | ------- | ------------- |
| 1          | ana@ex.com   | Ana         | 7        | Spin        | Ravi    | 555-0101      |
| 2          | ana@ex.com   | Ana         | 9        | Yoga        | Mei     | 555-0202      |
| 3          | bo@ex.com    | Bo          | 7        | Spin        | Ravi    | 555-0101      |

Ravi's phone number appears in every Spin booking. That causes **anomalies**:

- **Update anomaly**: Ravi changes his number; miss one row and the data contradicts itself.
- **Insert anomaly**: a new class with no bookings yet can't be recorded, because every row is a booking.
- **Delete anomaly**: cancel the last Yoga booking and you lose the fact that Mei teaches Yoga.

## First normal form (1NF)

Each cell holds **one value**, and rows are distinguishable by a key. A `classes` column containing `"Spin, Yoga"` breaks 1NF:
you can't index, join or update one class easily. Fix: one row per member-class pair.

## Second normal form (2NF)

In 1NF, and every non-key column depends on the **whole** key. Suppose attendance were keyed by `(member_email, class_id)`:
`member_name` depends only on `member_email`, part of the key, so it's duplicated for every class the member attends. Fix:
move it to a `members` table keyed by email.

## Third normal form (3NF)

In 2NF, and non-key columns depend **only on the key**, not on other non-key columns. In `classes(class_id, class_title,
trainer, trainer_phone)`, the phone depends on the trainer, not on the class. Fix: a `trainers` table.

The normalised design:

- `members(email PK, name)`
- `trainers(id PK, name, phone)`
- `classes(id PK, title, trainer_id FK)`
- `bookings(id PK, member_email FK, class_id FK)`

Each fact now lives in exactly one place. A short way to remember 1NF to 3NF: every non-key column depends on **the key, the
whole key, and nothing but the key**.

## Denormalization

Normalised data needs **joins** to read. When one page needs data from five tables and is viewed millions of times, those
joins become the bottleneck. **Denormalization** deliberately stores a copy where it's read:

- a `bookings` row also stores `class_title` so the "my bookings" page needs no join;
- a `classes` row keeps a `booked_count` instead of counting bookings every time;
- a separate **read model** (a precomputed table or document per page) is rebuilt from the normalised data.

The price: every copy must be kept consistent.

| Keep copies in sync by                             | Trade-off                                             |
| -------------------------------------------------- | ----------------------------------------------------- |
| Updating all copies in the same transaction        | Consistent, but writes are slower and touch more rows |
| Asynchronous updates from an event stream or queue | Fast writes; copies are briefly stale                 |
| Periodic rebuilds                                  | Simple; staleness up to the rebuild interval          |

## Choosing

- Start **normalised**: it's correct by construction and flexible for new queries.
- Denormalize **specific** hot read paths when measurements show joins are the problem, and decide how stale each copy may be.
- Write-heavy data with many readers of different shapes favours normalisation; read-heavy data with one dominant access
  pattern favours denormalized copies.

> [!question]- A table stores order_id, customer_id, customer_city. Which normal form does it break, and how do you fix it?
> 3NF: customer_city depends on customer_id, not on the order. Move it to a customers table.

## Key takeaways

- Redundancy causes update, insert and delete anomalies.
- 1NF: atomic values. 2NF: no dependence on part of a key. 3NF: no dependence on other non-key columns.
- "The key, the whole key, and nothing but the key."
- Denormalize deliberately for hot reads, and choose how copies stay consistent (same transaction, async, rebuild).
