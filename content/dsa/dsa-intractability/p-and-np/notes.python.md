---
id: p-and-np
version: 1
---

# P, NP and NP-completeness

Some problems have fast algorithms; for others, nobody has found anything much better than trying every possibility,
and there is strong reason to believe nobody will. Complexity theory gives names to these groups. You won't prove
theorems in an interview, but recognising a problem as **NP-hard** changes the conversation: you stop hunting for a fast
exact algorithm and discuss what to do instead.

## Decision problems

The theory is phrased in terms of **yes/no** questions. "What is the shortest route?" becomes "is there a route of length
at most k?". This loses nothing important: an algorithm for the yes/no version can usually find the optimum by binary
searching on k.

## P

**P** is the class of decision problems solvable in **polynomial time**, $O(n^c)$ for some constant $c$. Sorting,
shortest paths, minimum spanning trees, matching and 2-colouring are all in P. Polynomial time is the working definition of
"efficiently solvable".

## NP

**NP** is the class of decision problems where a "yes" answer can be **checked** in polynomial time given a suitable
hint, called a **certificate**.

- _Sudoku_: is this partially filled grid solvable? Finding a solution may be hard, but a filled grid is easy to check.
- _Subset sum_: does some subset of these numbers add up to T? Given the subset, adding it up takes linear time.
- _Hamiltonian path_: is there a path visiting every vertex once? Given the path, checking it is easy.

Every problem in P is also in NP (you can verify by just solving). NP does **not** mean "not polynomial"; it stands for
"nondeterministic polynomial", the guess-and-check view.

## P versus NP

Is every problem whose solutions are easy to **check** also easy to **solve**? That is the P vs NP question, open since
the 1970s. Most researchers believe P ≠ NP. Practically: if your problem is NP-complete, assume no polynomial algorithm
exists.

## Reductions

A **reduction** from problem A to problem B transforms any instance of A into an instance of B, in polynomial time, so that
the answers match. Then a fast algorithm for B gives a fast algorithm for A: **A is no harder than B**.

Example: deciding whether a graph has an **independent set** of size k (k vertices with no edges between them) reduces to
asking whether the **complement** graph has a **clique** of size k. Same question, rephrased.

Reductions transfer hardness: if a known hard problem A reduces to your problem B, your problem is at least as hard.

## NP-complete and NP-hard

- **NP-hard**: every problem in NP reduces to it. It is at least as hard as anything in NP (it need not be a yes/no
  problem or even in NP).
- **NP-complete**: NP-hard **and** in NP. These are the hardest problems inside NP. SAT (is this boolean formula
  satisfiable?) was the first one shown; thousands more followed by reduction.

All NP-complete problems are equally hard in this sense: a polynomial algorithm for any one of them would give one for all,
proving P = NP.

## Why it matters in an interview

If a problem asks for "the best subset", "the best ordering of all items", or "cover everything with the fewest sets", it
may be NP-hard. Then:

- check the **constraints**: if $n \le 20$, exponential search or bitmask DP is intended;
- look for **special structure** that makes it easy (trees, small numbers, sorted data);
- otherwise discuss **approximations** or **heuristics**, and say why an exact fast solution is unlikely.

Saying "this looks like set cover, which is NP-hard, so with n up to 10^5 I'd go for a greedy approximation" is a strong
answer.

> [!question]- Is "does this graph have a path of length at least k?" in NP?
> Yes: a path is the certificate, and checking its length and validity is fast. (It is in fact NP-complete.)

## Key takeaways

- P: solvable in polynomial time. NP: "yes" answers checkable in polynomial time with a certificate. P ⊆ NP.
- P vs NP is open; assume NP-complete problems have no polynomial algorithm.
- A reduction from A to B shows A is no harder than B; reductions carry hardness.
- NP-hard: at least as hard as everything in NP. NP-complete: NP-hard and in NP.
- Recognising NP-hardness redirects you to small-n search, special structure, or approximations.
