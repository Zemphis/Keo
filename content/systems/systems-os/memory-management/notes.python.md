---
id: memory-management
version: 1
---

# Memory and virtual memory

Where a variable lives decides how fast it is, how long it lives and what can go wrong with it. This lesson covers the
stack and the heap, the virtual memory system that gives each process its own private address space, and the memory
hierarchy that makes cache-friendly code so much faster.

## Stack vs heap

|                 | Stack                                                | Heap                                               |
| --------------- | ---------------------------------------------------- | -------------------------------------------------- |
| Holds           | Function frames: locals, arguments, return addresses | Dynamically created objects, containers' buffers   |
| Lifetime        | Automatic: freed when the function returns           | Until freed (in Python, when no reference remains) |
| Allocation cost | Moving a pointer: almost free                        | A search in the allocator's free lists: slower     |
| Size            | Small and fixed per thread (often 1 to 8 MB)         | Limited by available memory                        |
| Problems        | Stack overflow                                       | Leaks, fragmentation, use-after-free               |

A **stack overflow** happens when frames pile up beyond the stack's size, almost always from runaway or very deep recursion,
or from a huge local array. In CPython **every object lives on the heap**, even small ints; a frame holds only
references to them. CPython also caps recursion depth (about 1,000 by default) and raises `RecursionError` before the
real stack can overflow.

**Fragmentation**: after many allocations and frees of different sizes, free heap memory is split into small gaps, so a large
request may fail or need fresh memory even though enough is free in total.

## Virtual memory

Each process sees its own **virtual address space**, as if it had the whole memory to itself. The hardware and the kernel
translate every virtual address to a physical one:

- Memory is split into **pages** (typically 4 KB). Physical memory is split into **frames** of the same size.
- A **page table** per process maps virtual pages to frames.
- The **TLB** (translation lookaside buffer) caches recent translations, because walking the page table on every access would
  be far too slow.

What this buys:

- **Isolation**: a process can't even name another process's memory; a stray pointer crashes only itself.
- **More memory than RAM**: pages not used recently can be written to disk (**swapped**) and brought back on demand.
- **Sharing**: read-only pages such as library code can be mapped into many processes once.
- **Lazy allocation**: pages get real frames only when first touched.

A **page fault** occurs when a process touches a page that has no frame right now. The kernel finds or frees a frame, loads the
page if it was swapped out, updates the page table and resumes the process. A **minor** fault (no disk) costs microseconds;
a **major** fault (disk read) costs milliseconds. A machine that swaps constantly ("thrashing") slows to a crawl.

## The memory hierarchy

Rough latencies to remember (orders of magnitude matter, not exact numbers):

| Level                                 | Latency          | Size       |
| ------------------------------------- | ---------------- | ---------- |
| Register                              | under 1 ns       | bytes      |
| L1 cache                              | about 1 ns       | tens of KB |
| L2 / L3 cache                         | about 4 to 40 ns | MB         |
| Main memory (RAM)                     | about 100 ns     | GB         |
| SSD read                              | about 100 µs     | TB         |
| Network round trip in a data centre   | about 0.5 ms     |            |
| Network round trip across a continent | tens of ms       |            |

## Cache locality in code

Caches load memory in **lines** of 64 bytes. Reading one byte brings its neighbours along, so:

- walking an array in order is fast (each line serves 16 `int`s);
- jumping around memory (linked lists, pointer-heavy trees, column-wise traversal of a row-major matrix) misses the cache often
  and can be several times slower with the same big-O.

That's why arrays usually beat linked lists even for operations where the list has the better big-O on paper. In Python
the effect is muted, because a `list` stores references to objects scattered on the heap; packed buffers such as
`array.array`, `bytes` and NumPy arrays keep the values themselves contiguous.

> [!question]- Why can't a buggy process read another process's memory by guessing its addresses?
> Addresses are virtual and translated through the process's own page table, which has no mappings to the other process's
> frames.

## Key takeaways

- Stack: automatic, fast, small; heap: explicit lifetime, slower, can leak and fragment.
- Virtual memory maps pages to frames through per-process page tables, cached by the TLB.
- It gives isolation, lazy allocation, sharing and more memory than RAM (via swapping).
- Page faults are cheap when no disk is involved and very expensive when one is.
- Memory latency spans RAM ~100 ns, SSD ~100 µs, network ~0.5 ms or more; locality keeps code in the fast levels.
