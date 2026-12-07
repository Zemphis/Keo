---
id: space-complexity
version: 1
---

# Space complexity

Time is not the only cost. Interviewers often follow "what's the runtime?" with "and the space?", and sometimes the
whole point of a follow-up is to bring memory down. Space complexity uses the same Big-O language as time, applied to
memory.

## Auxiliary versus total space

- **Total space** counts everything, including the input.
- **Auxiliary space** counts only the extra memory your algorithm allocates on top of the input.

When an interviewer asks for the space complexity, they almost always mean auxiliary space. A function that sums a
list of $n$ numbers uses $O(1)$ auxiliary space even though the input itself takes $O(n)$. If you are unsure,
say which one you mean: "$O(1)$ extra space, not counting the input."

## Where memory goes

**Containers you create.** A list of $n$ elements, a set of up to $n$ keys, or an $n \times n$ table is
$O(n)$, $O(n)$ and $O(n^2)$ space.

**Copies, including hidden ones.** Passing a list to a function doesn't copy it (the function gets a reference to the
same list), but slicing does: `nums[1:]`, `nums[:]` and `s[i:j]` each build a new list or string. Slicing inside a
loop, or building strings with `+=`, quietly adds memory and time.

```python
def total(nums: list[int]) -> int:
    return sum(nums)         # nums refers to the caller's list: O(1) extra


def total_of_copy(nums: list[int]) -> int:
    return sum(nums[:])      # the slice copies the whole list: O(n) extra
```

**The call stack.** Every active function call keeps a stack frame with its parameters and locals. A recursive
function that goes $d$ levels deep uses $O(d)$ stack space, even if it never allocates anything.

```python
def sum_to(n: int) -> int:
    if n == 0:
        return 0
    return n + sum_to(n - 1)  # n frames are alive at the deepest point
```

`sum_to(n)` runs in $O(n)$ time **and** $O(n)$ space. A loop version uses $O(1)$ space. Recursion depth is also
limited in practice: Python stops at its recursion limit (1,000 frames by default, raised with
`sys.setrecursionlimit`), and very deep recursion is slow in Python anyway.

> [!warning] Count the deepest point, not the total calls
> Space is the memory alive _at the same time_. A recursion that makes $2^n$ calls but never goes more than $n$
> levels deep uses $O(n)$ stack space, because finished calls release their frames.

## In-place algorithms

An algorithm is **in place** when it uses $O(1)$ auxiliary space: a handful of variables, and possibly rewriting the
input. Reversing a list by swapping from both ends (or with `nums.reverse()`) is in place. `nums[::-1]` builds a reversed
copy, so it is not.

"$O(1)$ extra space" in a problem statement allows:

- a fixed number of variables (counters, indices, a few saved values);
- modifying the input array, unless the problem says not to.

It rules out a hash set, a copy of the input, or recursion whose depth grows with $n$.

## Trading space for time

Many speed-ups spend memory. Checking a list for duplicates:

| Approach                                        | Time           | Extra space         |
| ----------------------------------------------- | -------------- | ------------------- |
| Compare every pair                              | $O(n^2)$       | $O(1)$              |
| Sort a copy (`sorted`), then compare neighbours | $O(n \log n)$  | $O(n)$ for the copy |
| Add to a `set`, stop on a repeat                | $O(n)$ average | $O(n)$              |

None is "best" in general. If memory is tight, or the input may be sorted in place, sorting in place with
`nums.sort()` instead of `sorted` avoids the copy (Python's sort may still use up to $O(n)$ temporary memory). Precomputing is the same trade: building a prefix-sum table costs
$O(n)$ memory once and makes every range-sum query $O(1)$.

> [!tip] Say the trade-off out loud
> "I can do this in $O(n)$ time with a hash set, or $O(n \log n)$ time and $O(1)$ extra space by sorting in place."
> Offering both, and asking which matters more, is exactly what interviewers want to hear.

> [!question]- What is the space complexity of building every prefix of a string with `s.substr(0, i)` and keeping them all?
> The prefixes have lengths $1, 2, \dots, n$, which sum to $n(n+1)/2$ characters: $O(n^2)$ space.

## Key takeaways

- "Space complexity" usually means auxiliary space: memory beyond the input.
- Count containers, copies (pass by value, `substr`) and the call stack.
- Recursion depth $d$ costs $O(d)$ space; measure the deepest point, not the number of calls.
- In place means $O(1)$ extra space, possibly overwriting the input.
- Faster solutions often use more memory; name the trade-off and let the constraints decide.
