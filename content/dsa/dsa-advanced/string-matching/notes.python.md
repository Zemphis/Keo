---
id: string-matching
version: 1
---

# String matching with rolling hashes

"Does this pattern occur in this text, and where?" is one of the oldest algorithm questions. The naive answer compares
the pattern at every position. **Rolling hashes** compare a short number instead of a whole string, and update that
number in $O(1)$ as the window slides, giving expected linear time. The same trick answers many other substring
questions.

## The naive scan

For a text of length $n$ and a pattern of length $m$, try every start and compare character by character:
$O(n \cdot m)$ in the worst case (text "aaaa…a", pattern "aa…ab"). Fine for small inputs; too slow for $n = m = 10^5$.

## A polynomial hash

Treat a string as a number in base $B$ (some constant larger than the alphabet, often a random value), reduced modulo a
large prime $M$:

$$h(s_0 s_1 \dots s_{m-1}) = (s_0 B^{m-1} + s_1 B^{m-2} + \dots + s_{m-1}) \bmod M.$$

Equal strings always have equal hashes. Different strings **usually** have different hashes; when they don't, that is a
**collision**.

## Rolling the window

Sliding the window one position right removes the leftmost character and appends a new one:

$$h_{\text{new}} = \big((h_{\text{old}} - s_{\text{out}} \cdot B^{m-1}) \cdot B + s_{\text{in}}\big) \bmod M.$$

With $B^{m-1} \bmod M$ precomputed, that is $O(1)$ per step, so all window hashes of the text take $O(n)$.

```python
M, B = 1_000_000_007, 131
power = pow(B, m - 1, M)                         # B^(m-1) mod M
hp = ht = 0
for i in range(m):
    hp = (hp * B + ord(pat[i])) % M
    ht = (ht * B + ord(text[i])) % M
for i in range(n - m + 1):
    if hp == ht and text[i : i + m] == pat:     # verify on a hash match
        ...                                      # match at i
    if i + m < n:
        ht = (ht - ord(text[i]) * power) % M     # remove the outgoing character (% is never negative)
        ht = (ht * B + ord(text[i + m])) % M     # append the incoming one
```

This is the **Rabin-Karp** algorithm. Two details: Python's `%` is never negative, so subtracting needs no `+ M` fix
(C++ and Java need one), and reducing after every step keeps the numbers small and fast. `ord(ch)` turns a character into
its code.

## Handling collisions

- **Verify** on a hash match by comparing the actual strings (as above). Matches stay correct; the expected time is
  $O(n + m)$ because false alarms are rare.
- Where you can't afford verification (comparing many substrings at once), use **two independent hashes** (different
  moduli or bases) and treat equal pairs as equal strings. The chance of a double collision is negligible for interview
  sizes.
- Choose the base at random if inputs might be adversarial.

## Beyond finding one pattern

Rolling hashes give $O(1)$ substring comparison after $O(n)$ preprocessing, which helps with:

- counting **distinct substrings of a fixed length** (put each window's hash in a set);
- finding a repeated substring (combine with binary search on its length);
- comparing two substrings of the same string for equality, or checking palindromes with a forward and a backward hash.

## A deterministic alternative

**KMP** (Knuth-Morris-Pratt) finds all occurrences in guaranteed $O(n + m)$ with no hashing, using a "failure function"
that says how far the pattern can fall back after a mismatch. It's worth naming in an interview; rolling hashes are usually
quicker to write and more flexible.

> [!question]- Why subtract the outgoing character times B^(m−1) rather than times B^m?
> In a window of length m, the leftmost character is multiplied by $B^{m-1}$; it is removed before the remaining value is
> shifted by multiplying with B.

## Key takeaways

- Naive matching is $O(nm)$; Rabin-Karp is expected $O(n + m)$.
- Polynomial hash in base B modulo a large prime; update in $O(1)$ when the window slides.
- Reduce modulo M after every step; Python's `%` keeps values non-negative after subtraction.
- Verify matches, or use two hashes, to defend against collisions.
- Rolling hashes also count distinct fixed-length substrings and compare substrings in $O(1)$; KMP is the deterministic
  alternative.
