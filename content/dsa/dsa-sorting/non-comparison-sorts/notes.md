---
id: non-comparison-sorts
version: 1
---

# Counting sort and radix sort

Every sort so far decides the order by **comparing** elements, and no comparison sort can beat about $n \log n$
comparisons in the worst case. But when keys are small integers (ages, letters, digits, scores out of 100), you can
skip comparisons entirely and sort in linear time.

## Why comparison sorts need n log n

Think of a comparison sort as a decision tree: each comparison is a yes/no question, and each leaf is one possible
final order. There are $n!$ possible orders of $n$ distinct elements, so the tree needs at least $n!$ leaves, and a
binary tree with that many leaves has depth at least $\log_2(n!)$, which is about $n \log_2 n$. The depth is the number
of comparisons in the worst case. So $O(n \log n)$ is optimal **for comparison sorts**.

The way around it is to use more than yes/no answers, such as using a key as an array index.

## Counting sort

If every key is an integer in `[0, k)`, count how many times each value occurs, then write the values back in order:

```cpp
void countingSort(std::vector<int>& a, int k) {    // all values in [0, k)
    std::vector<int> cnt(k, 0);
    for (int x : a) cnt[x]++;
    int pos = 0;
    for (int v = 0; v < k; v++)
        while (cnt[v]--) a[pos++] = v;
}
```

Time $O(n + k)$, space $O(k)$. It is excellent when $k$ is about $n$ or smaller (exam scores, ages, lowercase letters)
and terrible when $k$ is huge: values up to $10^9$ would need a billion counters.

**Stable counting sort** for records (sorting objects by a small key, keeping ties in order) uses prefix sums of the
counts to find where each key's block starts, then places records in input order:

```cpp
std::vector<int> start(k + 1, 0);
for (const Rec& r : recs) start[r.key + 1]++;
for (int v = 0; v < k; v++) start[v + 1] += start[v];   // start[v] = first slot for key v
std::vector<Rec> out(recs.size());
for (const Rec& r : recs) out[start[r.key]++] = r;      // input order is kept within a key
```

## Radix sort

To sort numbers with many digits, sort by **one digit at a time**, from the least significant to the most significant,
using a **stable** counting sort for each digit:

1. sort by the ones digit;
2. stably sort by the tens digit;
3. and so on, up to the highest digit.

Stability is the key: after sorting by the tens digit, numbers with the same tens digit keep their order from the
previous pass, which was by ones digit. So after the last pass the order is correct on all digits.

With $d$ digits in base $b$, radix sort takes $O(d \cdot (n + b))$. For 32-bit integers processed one byte at a time
($b = 256$, $d = 4$) that is linear in $n$. Strings of equal length can be radix-sorted by character.

## Bucket sort

If values are spread roughly **uniformly** over a range (say floats in `[0, 1)`), split the range into $n$ buckets,
drop each value into its bucket, sort each small bucket (insertion sort), and concatenate. Expected time is $O(n)$ for
uniform data, but if everything lands in one bucket it degrades to the cost of the inner sort.

## Choosing

| Sort                     | Time            | Extra space | Use when                        |
| ------------------------ | --------------- | ----------- | ------------------------------- |
| Counting                 | $O(n + k)$      | $O(k)$      | integer keys in a small range   |
| Radix                    | $O(d(n + b))$   | $O(n + b)$  | fixed-width integers or strings |
| Bucket                   | $O(n)$ expected | $O(n)$      | uniformly distributed values    |
| Comparison (`std::sort`) | $O(n \log n)$   | $O(\log n)$ | anything else, or when in doubt |

> [!question]- You need to sort 10^6 ages between 0 and 120. Which sort, and what does it cost?
> Counting sort with 121 counters: $O(n + 121) = O(n)$ time and constant extra space.

## Key takeaways

- Comparison sorts need about $\log_2(n!) \approx n \log n$ comparisons in the worst case (decision-tree argument).
- Counting sort is $O(n + k)$ for integer keys in `[0, k)`; prefix sums make it stable for records.
- Radix sort applies a stable counting sort per digit, least significant first.
- Bucket sort is $O(n)$ expected for uniform data.
- These sorts trade generality and memory for speed; they need keys you can index by.
