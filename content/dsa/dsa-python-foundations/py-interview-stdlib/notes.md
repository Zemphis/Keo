---
id: py-interview-stdlib
version: 1
---

# The interview standard library

C++ has the STL; Python has a handful of standard-library modules that turn many interview problems into a few lines.
All of them are available in every interview environment and in Keo.

## collections.deque: a queue

A list is fast at the end and slow at the front: `nums.pop(0)` and `nums.insert(0, x)` shift every item, O(n). A
`deque` (double-ended queue) is O(1) at **both** ends, which makes it the queue for BFS:

```python
from collections import deque

queue = deque([start])
while queue:
    node = queue.popleft()        # O(1); list.pop(0) would be O(n)
    for nxt in neighbours[node]:
        queue.append(nxt)
```

It also has `appendleft` and `pop`, and `deque(maxlen=k)` keeps only the last k items.

## Counter and defaultdict

`Counter` counts things in one line:

```python
from collections import Counter

counts = Counter("mississippi")   # Counter({'i': 4, 's': 4, 'p': 2, 'm': 1})
counts["z"]                       # 0: a missing key counts as zero (no KeyError)
counts.most_common(2)             # [('i', 4), ('s', 4)]
Counter(a) == Counter(b)          # are a and b anagrams?
```

`defaultdict` creates a missing value on first use, from the function you give it:

```python
from collections import defaultdict

groups = defaultdict(list)        # a missing key starts as []
for word in words:
    groups[len(word)].append(word)
graph = defaultdict(list)         # adjacency lists
for a, b in edges:
    graph[a].append(b)
    graph[b].append(a)
```

## heapq: a priority queue

`heapq` keeps a plain list arranged as a binary **min-heap**: the smallest item is always at index 0.

```python
import heapq

heap = []
heapq.heappush(heap, 5)           # O(log n)
heapq.heappush(heap, 1)
heapq.heappush(heap, 3)
heap[0]                           # 1: peek at the smallest, O(1)
heapq.heappop(heap)               # 1: remove the smallest, O(log n)
heapq.heapify(nums)               # turn a list into a heap in place, O(n)
heapq.nsmallest(3, nums)          # the 3 smallest, O(n log 3)
```

Two tricks cover almost every use:

- **Max-heap:** there is none, so push `-x` and negate what you pop.
- **Carrying data:** push tuples. They compare by their first item, then the next on a tie:
  `heappush(heap, (distance, node))`. Add a tie-breaker such as an index if the later items can't be compared.

## bisect: binary search on a sorted list

```python
import bisect

a = [1, 3, 3, 3, 7]
bisect.bisect_left(a, 3)     # 1: the first index where 3 could go (the first 3)
bisect.bisect_right(a, 3)    # 4: just past the last 3
bisect.bisect_right(a, 3) - bisect.bisect_left(a, 3)   # 3: how many 3s
bisect.insort(a, 5)          # insert keeping a sorted (O(n) because of the shift)
```

`bisect_left(a, x)` is the number of items **smaller** than `x`; `bisect_right(a, x)` counts the items **at most**
`x`.

## Odds and ends

```python
import math
best = math.inf                    # bigger than any number; -math.inf is smaller than any
math.gcd(12, 18)                   # 6
from itertools import accumulate, combinations
list(accumulate([1, 2, 3]))        # [1, 3, 6]: prefix sums
list(combinations([1, 2, 3], 2))   # [(1, 2), (1, 3), (2, 3)]
```
