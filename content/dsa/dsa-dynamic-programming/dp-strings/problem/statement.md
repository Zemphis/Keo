An autocorrect engine estimates how costly it is to repair a typed word into the word the user intended. It may:

- **insert** a letter, costing `insertCost`;
- **delete** a letter, costing `deleteCost`;
- **replace** a letter with a different one. Replacing a vowel with a vowel or a consonant with a consonant costs
  `swapSameKind`; replacing a vowel with a consonant or a consonant with a vowel costs `swapOtherKind`.

Letters that are already correct can be kept for free. The vowels are `a`, `e`, `i`, `o` and `u`.

Return the minimum total cost to turn `typed` into `intended`.

**Constraints**

- `0 <= typed.length, intended.length <= 1000`
- both strings contain only lowercase English letters
- `0 <= insertCost, deleteCost, swapSameKind, swapOtherKind <= 1000`

**Example 1**

Input: typed = "cat", intended = "cut", insertCost = 3, deleteCost = 3, swapSameKind = 1, swapOtherKind = 4
Output: 1

Replace a with u: both are vowels.

**Example 2**

Input: typed = "dog", intended = "do", insertCost = 2, deleteCost = 5, swapSameKind = 1, swapOtherKind = 1
Output: 5

The extra g must be deleted.

**Example 3**

Input: typed = "ab", intended = "ba", insertCost = 1, deleteCost = 1, swapSameKind = 10, swapOtherKind = 10
Output: 2

Replacing is expensive, so delete the leading a and insert an a at the end.
