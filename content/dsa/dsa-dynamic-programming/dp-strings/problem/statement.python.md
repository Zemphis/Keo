An autocorrect engine estimates how costly it is to repair a typed word into the word the user intended. It may:

- **insert** a letter, costing `insert_cost`;
- **delete** a letter, costing `delete_cost`;
- **replace** a letter with a different one. Replacing a vowel with a vowel or a consonant with a consonant costs
  `swap_same_kind`; replacing a vowel with a consonant or a consonant with a vowel costs `swap_other_kind`.

Letters that are already correct can be kept for free. The vowels are `a`, `e`, `i`, `o` and `u`.

Return the minimum total cost to turn `typed` into `intended`.

**Constraints**

- `0 <= typed.length, intended.length <= 1000`
- both strings contain only lowercase English letters
- `0 <= insert_cost, delete_cost, swap_same_kind, swap_other_kind <= 1000`

**Example 1**

Input: typed = "cat", intended = "cut", insert_cost = 3, delete_cost = 3, swap_same_kind = 1, swap_other_kind = 4
Output: 1

Replace a with u: both are vowels.

**Example 2**

Input: typed = "dog", intended = "do", insert_cost = 2, delete_cost = 5, swap_same_kind = 1, swap_other_kind = 1
Output: 5

The extra g must be deleted.

**Example 3**

Input: typed = "ab", intended = "ba", insert_cost = 1, delete_cost = 1, swap_same_kind = 10, swap_other_kind = 10
Output: 2

Replacing is expensive, so delete the leading a and insert an a at the end.
