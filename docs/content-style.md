# Content style guide

How Keo's lessons should read. It applies to every lesson, whether a person writes it or it is drafted by
`npm run generate` and reviewed by a person. [content.md](content.md) covers the file format, the commands and the
review flow. The generator's authoring prompt (`tools/generate/prompts/system.md`) follows the same rules, so a
change here should go there too.

Lessons are licensed CC BY-SA 4.0. By contributing one, you agree to release it under that license.

## Who we write for

Someone who can already program, knows some C++ or Python, and is getting ready for software-engineering
interviews. They study in short sessions, often tired, between other things. Respect their time:

- Every lesson teaches **one idea** well enough to use it under interview pressure.
- Tie the idea to how it shows up in interview problems: the signal in a problem statement that says "use this".
- Assume what earlier lessons taught (the syllabus lists prerequisites), and nothing beyond that.

## Voice

- Plain, direct English. Short sentences. Talk to the reader as "you".
- Calm and precise, like Keo's interface. No hype ("blazing fast", "crush your interview"), no filler ("it's worth
  noting that", "in this lesson we will"), no emoji.
- Correct beats complete. A precise, slightly narrower statement is better than a sweeping one that is subtly
  wrong. If a claim has exceptions that matter in interviews, name them.
- Explain why, briefly. When an algorithm's correctness isn't obvious, give a few sentences of informal argument
  (a loop invariant, an exchange argument, "greedy stays ahead"). No formal proofs or lemma numbering.
- Use the same name for the same thing throughout a lesson and across lessons: "hash map" every time, rather
  than switching between "hash map", "dictionary" and "hash table", unless the lesson is about the difference.
- American spelling. Numbers: digits for anything measured ($n = 5$, 3 tests), words for small counts in prose
  ("two pointers").

## Notes

- 500–1100 words. Start with `# <Lesson title>`, then `##` sections: they become the outline in the side panel.
- Lead with the idea and a small example before any general rule.
- Code blocks are short and complete enough to compile in your head. Tag them (`cpp`, `python`).
- Use math (`$O(n \log n)$`) for complexity and formulas, not for ordinary numbers.
- Callouts, 2–4 per note, only where they help: `[!tip]` for a technique, `[!warning]` for a common bug,
  `[!example]` for a worked example, `[!question]-` (collapsed) for a check-yourself question with the answer inside.
- End with `## Key takeaways`: 3–5 bullets the learner could say out loud in an interview.

## Drills

- Each drill checks one thing the note taught. A learner who read the note carefully should get it right; one who
  skimmed should not.
- Wrong options are mistakes people actually make, not jokes or obviously wrong filler.
- Every drill has an explanation that says why the answer is right, and for a tempting wrong option, why it's
  wrong.
- Predict-output drills use programs short enough to trace by hand.

## Cards

- One fact per card. The front must make sense months later without the lesson open.
- Prefer cards that test recall of something useful in an interview (a complexity, an invariant, the shape of a
  loop) over trivia.
- Keep code-recall answers to a few lines: the learner types them from memory.
- A card's id never changes once shipped (it keys the learner's review history). Reword freely and bump `version`.

## Problems

- **Original only.** Invent the story, constraints and examples. Never copy or lightly reword a problem from
  LeetCode, a book, a course or anywhere else, and don't reuse their names. LeetCode is only a guide to which topics
  interviews cover.
- The statement gives the task, the input and output, the constraints (sizes and value ranges) and 2–3 examples
  that match the visible tests.
- Hints come in three steps: a nudge, the key idea, then nearly the solution.
- The editorial explains the intuition, the algorithm step by step, why it's correct, the time and space
  complexity, and the common mistakes.
- The reference solution is clean and optimal, with short comments, and passes every test (the build checks this).

## Inclusive and neutral

- Examples use neutral, everyday situations (inventories, schedules, maps, games). No politics, religion, violence
  or in-jokes that need outside context.
- Names in examples are varied and unremarkable. Don't assign people genders the example doesn't need; "they" is
  fine.
- No brand names, real companies or real people.

## Before you open a pull request

- `npm run check:content` passes: the schema is valid and every reference solution, starter and predict-output
  drill compiles and runs.
- You read the lesson in the app (`npm run dev`, then `/dev/review` for drafts), answered every drill and tried
  the problem.
- The review checklist is ticked, including originality for coding lessons.
