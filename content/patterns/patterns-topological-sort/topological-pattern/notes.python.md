---
id: topological-pattern
version: 1
---

# Recognising dependency problems

Whenever things must happen **in an order constrained by "this before that"**, you have a directed graph and the tool is a
topological sort. Course plans, build systems, task schedulers, recipe steps, spreadsheet recalculation, package installs:
all are dependency graphs. This lesson is about spotting them and picking the right variant.

## The cues

- "prerequisites", "depends on", "must come before", "requires", "after".
- "Is it possible to finish everything?" (cycle detection).
- "Give an order" / "the smallest order" (topological order, sometimes with a tie rule).
- "How long does the whole project take if independent tasks run in parallel?" (longest path in a DAG).
- Hidden cases: inferring an ordering from examples (the order of letters in an unknown alphabet from sorted words), or
  any "ranking from pairwise comparisons".

## Build the graph carefully

Decide the edge direction once: `a → b` means **a must happen before b**. Translate the input accordingly ("b requires a" is
`a → b`). Most bugs in these problems are reversed edges, which silently produce a reversed order.

## Kahn's algorithm as the default

Repeatedly take a task with no remaining prerequisites (in-degree 0), output it, and decrement the in-degrees of the tasks
that depend on it.

- **Feasibility**: if fewer than `n` tasks are output, the rest are on or behind a cycle: impossible.
- **Any valid order**: the output sequence.
- **Lexicographically smallest order**: replace the queue with a **min-heap**, so among available tasks the smallest is always
  taken next. $O((V + E) \log V)$.
- **Rounds / levels**: process the queue one layer at a time; each layer can run in parallel.

## Dynamic programming on a DAG

A topological order is exactly an order in which every node's predecessors are processed first, which is what a DP over a
DAG needs. For the **earliest finish time** with durations and unlimited parallelism:

$$\text{start}(v) = \max_{u \to v} \text{finish}(u), \qquad \text{finish}(v) = \text{start}(v) + \text{duration}(v),$$

computed in topological order; the project takes $\max_v \text{finish}(v)$. This is the **longest path** (the critical path),
which is easy on a DAG even though longest simple paths are hard in general graphs. The same scheme counts paths, finds
the number of ways to reach each node, or the best score along any path.

> [!question]- "Words are sorted by an unknown alphabet: ab, ac, cb. Order the letters." Which edges do you get?
> Compare neighbours at their first difference: "ab" vs "ac" gives b → c; "ac" vs "cb" gives a → c. A topological order is
> a, b, c (or b, a, c).

## Key takeaways

- Cues: prerequisites, "before/after", feasibility of finishing everything, orders, project timing.
- Fix the edge direction (`a → b` = a before b) before coding.
- Kahn's algorithm: in-degree 0 first; fewer than n outputs means a cycle.
- Min-heap instead of queue for the lexicographically smallest order; rounds for parallel stages.
- DP in topological order gives longest paths (critical paths), path counts and best path scores in a DAG.
