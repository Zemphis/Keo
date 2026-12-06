---
id: backtracking
version: 1
---

# Backtracking

Some problems ask for **every** arrangement that satisfies a rule: all subsets with a given sum, all valid
placements, all ways to split a string. Backtracking builds candidates one choice at a time, explores each choice
recursively, and **undoes** it before trying the next. Its cost is exponential, so the skill is organising the search
cleanly and cutting off hopeless branches early.

## Choose, explore, un-choose

```cpp
void backtrack(State& state) {
    if (isComplete(state)) { record(state); return; }
    for (Choice c : choices(state)) {
        if (!isValid(state, c)) continue;
        apply(state, c);       // choose
        backtrack(state);      // explore
        undo(state, c);        // un-choose
    }
}
```

Because the same `state` object is shared by every call, the **undo** step is what lets the next choice start from a
clean slate. Forgetting it is the classic bug: choices leak into sibling branches.

## The three standard shapes

**Subsets**: at each index, include the element or skip it. $2^n$ leaves.

```cpp
void subsets(const std::vector<int>& a, int i, std::vector<int>& cur, std::vector<std::vector<int>>& out) {
    if (i == (int)a.size()) { out.push_back(cur); return; }
    subsets(a, i + 1, cur, out);         // skip a[i]
    cur.push_back(a[i]);                 // take a[i]
    subsets(a, i + 1, cur, out);
    cur.pop_back();                      // undo
}
```

**Combinations** (subsets of a fixed size k): loop over the next element starting after the last one chosen, so each
combination is generated once, in increasing index order.

```cpp
void combos(int n, int k, int start, std::vector<int>& cur, std::vector<std::vector<int>>& out) {
    if ((int)cur.size() == k) { out.push_back(cur); return; }
    for (int i = start; i < n; i++) {
        cur.push_back(i);
        combos(n, k, i + 1, cur, out);
        cur.pop_back();
    }
}
```

**Permutations**: every element in every position. Keep a `used` array, and at each depth try every unused element:
$n!$ leaves.

## Pruning

The search tree is exponential, so cutting a branch as soon as it **can't** lead to a valid answer is what makes
backtracking practical:

- stop when the partial sum already exceeds the target (with non-negative values);
- stop when there aren't enough elements left to reach size k (`n - i < k - cur.size()`);
- check constraints when making a choice, not only at the end.

A check at the leaf discards bad candidates; a check at the choice discards whole subtrees of them.

> [!tip] Output order for free
> Exploring choices in increasing index order produces results in lexicographic order of their index lists, so you
> rarely need to sort the output afterwards.

## Cost

Count the leaves and multiply by the work per leaf: subsets are $O(2^n \cdot n)$ (copying each subset), permutations
$O(n! \cdot n)$. That is fine for $n$ up to about 20 for subsets and 10 for permutations, and the constraints usually
say so. Pruning improves typical running time but rarely the worst case.

> [!question]- Generating size-2 combinations of {0, 1, 2, 3} with the start-index loop, what comes first and last?
> First [0, 1], last [2, 3]. The loop picks increasing indices, so the six combinations come out in lexicographic order.

## Key takeaways

- Backtracking = choose, explore recursively, un-choose; the undo keeps branches independent.
- Subsets: include or skip. Combinations: loop from a start index. Permutations: try every unused element.
- Prune as early as possible: an invalid partial choice cuts a whole subtree.
- Exploring in increasing order gives lexicographic output.
- Cost is the number of leaves times the work per leaf, typically $2^n$ or $n!$.
