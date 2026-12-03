import type { LessonContent, LessonSummary, Track, Unit } from './types';

/** Fake curriculum so the shell has something to show until Phase 3 builds the real content. */
export const MOCK_CURRICULUM: Track[] = [
  {
    id: 'dsa',
    title: 'DSA Fundamentals',
    units: [
      {
        id: 'dsa-complexity',
        title: 'Complexity',
        lessons: [
          { id: 'big-o', title: 'Big-O notation', status: 'done', dueCount: 3 },
          { id: 'space-complexity', title: 'Space complexity', status: 'in_progress', dueCount: 1 },
        ],
      },
      {
        id: 'dsa-arrays',
        title: 'Arrays & Hashing',
        lessons: [
          { id: 'arrays-basics', title: 'Arrays and strings', status: 'available', dueCount: 0 },
          { id: 'hash-maps', title: 'Hash maps', status: 'available', dueCount: 0 },
          { id: 'prefix-sums', title: 'Prefix sums', status: 'locked', dueCount: 0 },
        ],
      },
    ],
  },
  {
    id: 'patterns',
    title: 'Interview Patterns',
    units: [
      {
        id: 'patterns-two-pointers',
        title: 'Two Pointers',
        lessons: [
          { id: 'opposite-ends', title: 'Opposite ends', status: 'locked', dueCount: 0 },
          { id: 'fast-slow', title: 'Fast and slow pointers', status: 'locked', dueCount: 0 },
        ],
      },
    ],
  },
  {
    id: 'systems',
    title: 'System Design',
    units: [
      {
        id: 'systems-caching',
        title: 'Caching',
        lessons: [{ id: 'cache-basics', title: 'Cache basics', status: 'locked', dueCount: 0 }],
      },
    ],
  },
];

// String.raw keeps LaTeX backslashes; md() then turns the escaped \` back into real backticks.
const md = (strings: TemplateStringsArray, ...values: unknown[]) =>
  String.raw(strings, ...values).replaceAll('\\`', '`');

const NOTES: Record<string, string> = {
  'big-o': md`
# Big-O notation

Big-O describes how the **running time** (or memory) of an algorithm grows as the input size $n$ grows. It ignores constants and lower-order terms, so $3n^2 + 5n + 7$ is simply $O(n^2)$.

> [!tip] Rule of thumb
> Count the loops over the input. One loop is usually $O(n)$; a loop inside a loop is usually $O(n^2)$.

## Common classes

| Class         | Name         | Example             |
| ------------- | ------------ | ------------------- |
| $O(1)$        | Constant     | Index into an array |
| $O(\log n)$   | Logarithmic  | Binary search       |
| $O(n)$        | Linear       | Sum a vector        |
| $O(n \log n)$ | Linearithmic | \`std::sort\`         |
| $O(n^2)$      | Quadratic    | Compare every pair  |

## An example in C++

~~~cpp
#include <vector>

// O(n^2): every pair (i, j) is checked once.
bool hasDuplicate(const std::vector<int>& a) {
    for (size_t i = 0; i < a.size(); ++i)
        for (size_t j = i + 1; j < a.size(); ++j)
            if (a[i] == a[j]) return true;
    return false;
}
~~~

The inner loop runs $\sum_{i=0}^{n-1}(n - i - 1) = \frac{n(n-1)}{2}$ times, which is $O(n^2)$.

> [!warning]
> Big-O is an _upper bound_ on growth, not a stopwatch. An $O(n)$ algorithm with a huge constant can be slower than an $O(n \log n)$ one for small inputs.

> [!question]- Why do we drop the base of the logarithm?
> Because $\log_a n = \frac{\log_b n}{\log_b a}$, and $\frac{1}{\log_b a}$ is just a constant factor.

- [x] Know the common classes
- [ ] Analyze nested loops
  `,
  'hash-maps': md`
# Hash maps

A hash map stores key → value pairs with **average** $O(1)$ insert, lookup and delete. In C++ that is \`std::unordered_map\`.

~~~cpp
#include <string>
#include <unordered_map>

std::unordered_map<std::string, int> counts;
for (const auto& word : words) counts[word]++;
~~~

> [!note] Worst case
> If many keys land in the same bucket, operations degrade to $O(n)$. Good hash functions make this rare.

> [!success]+ When to reach for one
> Whenever you catch yourself searching a list for "have I seen this before?", a hash set or map turns an $O(n)$ search into $O(1)$.
  `,
};

export function findLesson(id: string): { track: Track; unit: Unit; lesson: LessonSummary } | null {
  for (const track of MOCK_CURRICULUM)
    for (const unit of track.units)
      for (const lesson of unit.lessons) if (lesson.id === id) return { track, unit, lesson };
  return null;
}

export function getLessonContent(id: string): LessonContent | null {
  const found = findLesson(id);
  if (!found) return null;
  const notes =
    NOTES[id] ??
    `# ${found.lesson.title}\n\n> [!info] Coming soon\n> This lesson's content arrives with the content pipeline (Phase 3).\n`;
  return { id, title: found.lesson.title, notes };
}

export function totalDue(tracks: Track[]): number {
  return tracks.reduce(
    (sum, t) => sum + t.units.reduce((s, u) => s + u.lessons.reduce((x, l) => x + l.dueCount, 0), 0),
    0,
  );
}
