---
id: eviction-policies
version: 1
---

# Eviction policies

A cache has a fixed amount of memory. When it is full and a new item arrives, something must go. The **eviction
policy** decides what, and it directly sets the hit rate. "Design an LRU cache" is also one of the most common
interview coding questions, so this lesson covers both the policies and the $O(1)$ implementation.

## The main policies

- **FIFO** (first in, first out): evict the item that was **inserted** longest ago, regardless of use.
- **LRU** (least recently used): evict the item whose last **access** is oldest.
- **LFU** (least frequently used): evict the item **accessed the fewest times**.
- **Random**: evict any item. Surprisingly decent, and nearly free to implement.

## One sequence, three policies

Capacity 2, requests `A B A C A B`:

| Request | FIFO contents      | LRU contents (most recent last) | LFU contents (use counts) |
| ------- | ------------------ | ------------------------------- | ------------------------- |
| A       | miss: A            | miss: A                         | miss: A1                  |
| B       | miss: A B          | miss: A B                       | miss: A1 B1               |
| A       | **hit**            | **hit**: B A                    | **hit**: A2 B1            |
| C       | miss, evict A: B C | miss, evict B: A C              | miss, evict B: A2 C1      |
| A       | miss, evict B: C A | **hit**: C A                    | **hit**: A3 C1            |
| B       | miss, evict C: A B | miss, evict C: A B              | miss, evict C: A3 B1      |
| Hits    | 1                  | 2                               | 2                         |

FIFO threw out A, the most popular item, just because it arrived first.

## Where each wins and fails

| Policy | Good for                                   | Weakness                                                                                                          |
| ------ | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| FIFO   | simple, data that ages naturally           | ignores popularity                                                                                                |
| LRU    | most workloads: recent use predicts reuse  | one large **scan** (a report reading every row once) flushes all the hot items                                    |
| LFU    | stable popularity (a few items always hot) | items that were hot long ago keep high counts and never leave; new items get evicted before they can build counts |
| Random | very large caches, low overhead            | no intelligence                                                                                                   |

Real systems blend these. Many use LFU with counts that decay over time, or LRU variants that protect items seen more
than once from a single scan.

## LRU in O(1)

An LRU cache needs `get(key)` and `put(key, value)` in $O(1)$. Two structures together do it:

- a **doubly linked list** ordered by recency (most recent at the front), so moving an item to the front and removing
  the last item are $O(1)$;
- a **hash map** from key to that key's list node, so finding the node is $O(1)$.

In C++, `std::list` is the doubly linked list, and `splice` moves a node to the front without copying or
invalidating iterators:

```cpp
class LRUCache {
    int capacity;
    std::list<std::pair<int, int>> items;   // (key, value), most recent first
    std::unordered_map<int, std::list<std::pair<int, int>>::iterator> where;

public:
    explicit LRUCache(int cap) : capacity(cap) {}

    int get(int key) {
        auto it = where.find(key);
        if (it == where.end()) return -1;
        items.splice(items.begin(), items, it->second);  // mark as most recent
        return it->second->second;
    }

    void put(int key, int value) {
        auto it = where.find(key);
        if (it != where.end()) {                          // update an existing key
            it->second->second = value;
            items.splice(items.begin(), items, it->second);
            return;
        }
        if ((int)items.size() == capacity) {              // evict the least recent
            where.erase(items.back().first);
            items.pop_back();
        }
        items.emplace_front(key, value);
        where[key] = items.begin();
    }
};
```

> [!warning] Keep both structures in sync
> Every eviction must erase the key from the map **and** the node from the list. The list stores the key alongside
> the value precisely so that eviction can find the map entry to erase.

> [!note] Approximate LRU
> Keeping a strict recency list costs memory and a pointer update on every read. Large caches often approximate it:
> Redis, for example, samples a few keys and evicts the least recently used among them.

## TTL expiry

Separately from eviction, items can carry a **time to live**: after it passes, the item is treated as missing even if
there is space. Eviction handles "the cache is full"; TTL handles "the data may be stale". Most caches use both.

> [!question]- With capacity 2 and LRU, what is evicted after the requests put(1), put(2), get(1), put(3)?
> Key 2: `get(1)` made 1 the most recent, so 2 is the least recently used when 3 arrives.

## Key takeaways

- FIFO evicts the oldest insert, LRU the oldest access, LFU the fewest accesses, random anything.
- LRU suits most workloads but is flushed by scans; LFU holds on to formerly hot items.
- LRU in $O(1)$: a doubly linked list by recency plus a hash map from key to list node.
- In C++, `std::list::splice` moves a node to the front in $O(1)$; evict from the back and erase the map entry too.
- TTL expiry handles staleness; eviction handles running out of space.
