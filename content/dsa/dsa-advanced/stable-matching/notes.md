---
id: stable-matching
version: 1
---

# Stable matching

Medical residents apply to hospitals, students to schools, and each side ranks the other. Any assignment risks a pair
who would both rather be with each other than with whom they were given: they'd break the arrangement. A **stable
matching** has no such pair, and a simple propose-and-reject algorithm always finds one.

## The problem

There are two groups of equal size $n$: call them **proposers** and **receivers**. Each person ranks everyone in the
other group. A **matching** pairs each proposer with exactly one receiver.

An **unstable pair** (or blocking pair) is a proposer `p` and a receiver `r`, not matched to each other, such that `p`
prefers `r` to their current partner **and** `r` prefers `p` to theirs. A matching is **stable** if it has no unstable
pair. Note that stable doesn't mean everyone gets their first choice; it means nobody has a mutually better option.

## The propose-and-reject algorithm

Known as the Gale-Shapley algorithm:

1. Everyone starts free.
2. While some proposer `p` is free and hasn't yet proposed to everyone, `p` proposes to the highest-ranked receiver `r`
   they haven't proposed to yet.
3. If `r` is free, `r` tentatively accepts. If `r` holds an offer from `p'` but prefers `p`, `r` swaps: accepts `p` and
   frees `p'`. Otherwise `r` rejects `p`.
4. When no free proposer remains, the tentative pairs are the matching.

```cpp
// prefP[p] = receivers in p's order; rankR[r][p] = position of p in r's list (lower is better).
std::vector<int> stableMatch(const std::vector<std::vector<int>>& prefP, const std::vector<std::vector<int>>& rankR) {
    int n = prefP.size();
    std::vector<int> next(n, 0), partnerOfR(n, -1);
    std::queue<int> freeP;
    for (int p = 0; p < n; p++) freeP.push(p);
    while (!freeP.empty()) {
        int p = freeP.front(); freeP.pop();
        int r = prefP[p][next[p]++];                    // best receiver not yet tried
        if (partnerOfR[r] == -1) partnerOfR[r] = p;
        else if (rankR[r][p] < rankR[r][partnerOfR[r]]) {
            freeP.push(partnerOfR[r]);                  // previous proposer is freed
            partnerOfR[r] = p;
        } else freeP.push(p);                           // rejected; p tries the next receiver
    }
    return partnerOfR;
}
```

Precomputing `rankR` makes "does r prefer p?" an $O(1)$ lookup.

## Why it works (informally)

- **It ends**: each proposer proposes to each receiver at most once, so there are at most $n^2$ proposals: $O(n^2)$ time.
- **Everyone is matched**: a receiver, once proposed to, stays matched (only trading up). If some proposer ended up
  free, they would have proposed to every receiver, so every receiver would be matched, which is impossible with equal
  group sizes.
- **It is stable**: suppose `p` prefers `r` to their final partner. Then `p` proposed to `r` earlier and was rejected or
  later dropped, both times in favour of someone `r` liked more. Receivers only trade up, so `r` ends with someone they
  prefer to `p`. So `(p, r)` can't be an unstable pair.

## Who benefits

The result depends on which side proposes. The **proposing side** gets the best partner it could have in **any** stable
matching, and the receiving side gets the worst it could have. That asymmetry matters in practice: residency matching
programs debated which side should propose.

Real applications: medical residency matching, school choice systems, assigning students to projects or reviewers to
papers (with extensions for capacities, like a hospital accepting several residents).

> [!question]- What is the maximum number of proposals with n proposers and n receivers?
> At most $n^2$: each proposer proposes to each receiver at most once (the exact worst case is a little lower).

## Key takeaways

- A matching is stable when no proposer and receiver both prefer each other to their assigned partners.
- Propose-and-reject: free proposers propose in preference order; receivers keep their best offer so far.
- At most $n^2$ proposals: $O(n^2)$ time with a precomputed rank table.
- It always produces a perfect, stable matching; receivers only trade up.
- The proposing side gets its best stable partner; the receiving side gets its worst.
