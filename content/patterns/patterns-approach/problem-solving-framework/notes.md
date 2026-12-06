---
id: problem-solving-framework
version: 1
---

# A framework for coding interviews

Strong candidates don't solve interview problems by flashes of insight. They follow a routine that keeps them moving and
keeps the interviewer informed, so that even when the insight comes slowly, the interview still shows good problem
solving. This lesson lays out that routine, step by step.

## What interviewers evaluate

Most interviewers score four things, not just "did it pass":

- **Problem solving**: how you get from the problem to an algorithm, including how you use hints.
- **Communication**: whether they can follow your thinking.
- **Code quality**: correct, readable, well-structured code.
- **Testing**: whether you find your own bugs.

The steps below are designed to show all four.

## 1. Listen carefully

Every detail in a problem statement is usually there for a reason. "The array is sorted" hints at binary search or two
pointers. "Values are between 1 and 100" hints at counting. "Called many times" suggests precomputation or caching. If you
reach an algorithm without using a detail, ask yourself whether that detail would enable a better one. Ask clarifying
questions: input sizes, value ranges, duplicates, empty input, what to return when there's no answer.

## 2. Draw a good example

Make it **specific** (real numbers, not just "x"), **large enough** (5 to 8 elements, not 2), and **not a special case**
(not already sorted, no accidental symmetry). Small or special examples hide patterns and mislead you.

## 3. State a brute force

Say the simplest correct solution out loud, with its time and space cost, even if it's terrible: "Check every pair, so
$O(n^2)$ time, $O(1)$ space." This proves you understand the problem, gives a fallback, and gives you something concrete
to optimise. Don't code it yet.

## 4. Optimise

Improve the brute force. Ask where it does unnecessary or repeated work, which data structure would make the slow part
fast, and whether sorting or precomputation helps. (The next lesson covers specific techniques.) Keep talking: share what
you're trying and why.

## 5. Walk through the approach

Before coding, trace your algorithm on the example **in words**. This catches gaps while they're cheap to fix and makes
sure you know exactly what you're about to write.

## 6. Implement

Write clean code, as if for production:

- **Modular**: pull logical pieces into helper functions; it's fine to write `isValid(...)` and fill it in later.
- **Good names**: `left`, `count`, `bestSoFar`, not `a`, `b`, `c`.
- **Handle errors** sensibly; mention edge cases even if you don't code all of them.
- Use the language's standard library rather than reinventing it.

## 7. Test

Don't just announce "done". Read your code critically, trace a small example through it, and check edge cases. Fix bugs by
understanding them, not by tweaking until the output looks right. (A later lesson goes deeper.)

## Thinking aloud and hints

Silence is the enemy: the interviewer can't credit reasoning they can't hear. Narrate what you're considering, including
dead ends ("A heap would give me the top element quickly, but I also need deletions from the middle…"). When given a hint,
treat it as information, not a criticism: work out why it helps and use it.

> [!tip] Time management
> Roughly: a few minutes understanding and on examples, a few on the brute force, most of the time on optimising and
> coding, and always leave time to test. A tested, correct, slightly slower solution beats an untested clever one.

> [!question]- Why say the brute force if you're going to replace it?
> It shows you understand the problem, gives a correct fallback, and creates a concrete baseline to optimise and compare
> against.

## Key takeaways

- Interviewers score problem solving, communication, code quality and testing.
- Listen for every detail and ask clarifying questions; unused details often point to a better algorithm.
- Draw a specific, large-enough, non-special example; state a brute force with its cost.
- Optimise, walk through the approach in words, then write clean modular code.
- Test before saying done, and think aloud throughout; use hints as information.
