---
id: data-modeling
version: 1
---

# Designing a schema

In a design interview, after the requirements and the API, you sketch the data model. A clear schema makes the rest of the
design easy to discuss: which queries are cheap, what must be indexed, where the data will need splitting. This lesson walks
through the process on a small online course platform.

## Step 1: find the entities

Read the requirements and underline the nouns that have their own data and identity:

> Instructors publish **courses**. A course has ordered **lessons**. **Students** enroll in courses, track which lessons they've
> completed, and can leave one **review** per course.

Entities: `users` (students and instructors are both users), `courses`, `lessons`, `enrollments`, `lesson_progress`, `reviews`.

## Step 2: find the relationships

| Relationship                | Kind                               | How it's stored                                                |
| --------------------------- | ---------------------------------- | -------------------------------------------------------------- |
| Instructor → courses        | One-to-many                        | `courses.instructor_id` foreign key                            |
| Course → lessons            | One-to-many                        | `lessons.course_id`, plus a `position` for order               |
| Students ↔ courses          | Many-to-many                       | Join table `enrollments(user_id, course_id)`                   |
| Student ↔ lessons completed | Many-to-many                       | Join table `lesson_progress(user_id, lesson_id, completed_at)` |
| Student ↔ course reviews    | Many-to-many, at most one per pair | `reviews` with a unique `(user_id, course_id)`                 |

One-to-many: put the foreign key on the "many" side. Many-to-many: a **join table** whose rows are the pairs, often with extra
data about the relationship itself (enrollment date, progress).

## Step 3: choose keys and columns

```text
users(id PK, email UNIQUE, name, created_at)
courses(id PK, instructor_id FK -> users, title, published_at)
lessons(id PK, course_id FK -> courses, position, title, body_url)
enrollments(user_id FK, course_id FK, enrolled_at, PRIMARY KEY (user_id, course_id))
lesson_progress(user_id FK, lesson_id FK, completed_at, PRIMARY KEY (user_id, lesson_id))
reviews(id PK, user_id FK, course_id FK, rating, text, UNIQUE (user_id, course_id))
```

- **Surrogate keys** (auto-generated ids) are stable; **natural keys** (email) can change, so make them `UNIQUE` columns rather
  than primary keys.
- Composite primary keys on join tables prevent duplicates for free.
- Large content (videos, long lesson bodies) goes to **object storage**; the table keeps a URL.

## Step 4: check the queries

List the important reads and make sure each is cheap:

| Query                                     | Supported by                                                            |
| ----------------------------------------- | ----------------------------------------------------------------------- |
| A course page with its lessons in order   | Index on `lessons(course_id, position)`                                 |
| "My courses" for a student                | `enrollments` primary key starts with `user_id`                         |
| Students in a course (for the instructor) | Index on `enrollments(course_id)`                                       |
| Average rating on the course page         | `AVG` over `reviews(course_id)`, or a denormalized `courses.rating_avg` |

## Step 5: what changes at huge volume

Suppose the platform grows to hundreds of millions of students:

- **Partition** large tables by a key that keeps each common query on one machine: `lesson_progress` and `enrollments` by
  `user_id`, so a student's dashboard reads one partition. (The instructor's "who is enrolled" query then spans partitions; serve
  it from a separate copy keyed by `course_id`.)
- **Denormalized read models**: precompute a course's enrollment count and rating average rather than aggregating on every page
  view.
- **Archive** cold data: progress for courses finished years ago moves to cheaper storage.
- **Different stores for different shapes**: lesson progress events could flow into an append-only log for analytics.

## Common mistakes

- Storing a list of ids in one column (breaks 1NF, impossible to index or join).
- Using a mutable natural key (email, username) as the primary key everywhere.
- Forgetting the uniqueness rule from the requirements ("one review per course").
- Designing tables without checking the important queries.

> [!question]- Where does "date the student enrolled" belong: users, courses or enrollments?
> enrollments. It describes the relationship between one student and one course, not either side alone.

## Key takeaways

- Entities from the nouns; one-to-many as a foreign key on the many side; many-to-many as a join table.
- Prefer surrogate primary keys; enforce natural uniqueness with UNIQUE constraints.
- Check every important query against an index or key.
- At scale, partition by the key of the dominant access pattern, add denormalized read models and archive cold data.
