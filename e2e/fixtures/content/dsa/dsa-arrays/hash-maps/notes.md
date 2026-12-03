---
id: hash-maps
version: 1
---

# Hash maps

A hash map stores key → value pairs with **average** $O(1)$ insert, lookup and delete. In C++ that is `std::unordered_map`.

```cpp
#include <string>
#include <unordered_map>

std::unordered_map<std::string, int> counts;
for (const auto& word : words) counts[word]++;
```

> [!note] Worst case
> If many keys land in the same bucket, operations degrade to $O(n)$. Good hash functions make this rare.

> [!success]+ When to reach for one
> Whenever you catch yourself searching a list for "have I seen this before?", a hash set or map turns an $O(n)$ search into $O(1)$.
