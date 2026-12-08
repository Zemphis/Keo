# Launch kit

Drafts and a checklist for the public launch (ROADMAP step 49). Edit the wording to sound like you; replace every
`<…>` before posting.

## Before launch day

- [ ] The release workflow built `v<version>` and the GitHub Release has the installer and `latest.json`.
- [ ] On a clean Windows PC (or a fresh Windows Sandbox): install, go offline, open a lesson, solve a problem in C++
      and in Python, review a card. Then go online, sign in with Google and with an email code, and check progress
      syncs to a second install.
- [ ] Update from the previous release keeps progress (install the old version, use it, let it update).
- [ ] The Google consent screen is **published** (not "Testing"), with the privacy policy and terms URLs.
- [ ] Supabase: production redirect URLs, rate limits and Turnstile on (docs/supabase-setup.md §8); the migrate
      workflow has applied every migration.
- [ ] GitHub Pages is live: home, `/privacy/`, `/terms/`, `/captcha/`.
- [ ] README: download link, screenshots, the SmartScreen note (below), and demo GIFs.
- [ ] Record the demo GIFs (below) and attach them to the release notes too.

## Demo GIFs

Short (8–15 s), 1280×800 window, dark theme, no personal data on screen. ScreenToGif or ShareX work well on
Windows; keep each under ~5 MB so GitHub renders it inline.

1. **Lesson → drill**: open a lesson, scroll the note, answer two drills (one wrong, showing the explanation).
2. **Code**: a problem in C++, Run fails one test, fix, Submit passes. Then the same in Python.
3. **Review**: three cards, rating with the keyboard (1–4), ending on "All caught up".
4. **Streak**: the status bar streak and the paw-print calendar on the Stats page.

## SmartScreen note (for the README and release notes)

> Windows may show "Windows protected your PC" the first time you run the installer, because Keo's installer isn't
> signed with a paid certificate yet. Click **More info → Run anyway**. The installer is built from this repository
> by GitHub Actions; each release lists the file's SHA-256 so you can check it.

## Show HN

**Title** (max 80 chars): `Show HN: Keo – Anki, Duolingo and LeetCode in one offline interview-prep app`

**Text:**

> Hi HN, I built Keo, a free and open-source (GPL) desktop app for software-engineering interview prep.
>
> I kept juggling three tools: notes for concepts, Anki to remember them, and LeetCode to practise. Keo puts them
> into one loop. Each lesson is a short note, a few drills to check you understood it, and usually a coding problem.
> Finishing a lesson adds its cards to a spaced-repetition queue (FSRS), so the ideas stick.
>
> Some details that might interest HN:
>
> - C++ and Python run entirely on your machine: clang compiled to WebAssembly (with a precompiled STL header to
>   get compiles to ~1 s) and Pyodide, each in a Web Worker. No code-execution server, so it works offline.
> - It's a Tauri app (WebView2): a 40 MB installer, mostly the two language runtimes.
> - Progress lives locally in IndexedDB; an optional account syncs it through Supabase with row-level security and
>   a newest-change-wins outbox.
> - All <n> lessons and problems are original, drafted with an LLM and then reviewed and tested by hand; every
>   reference solution runs against its tests in CI.
> - No ads, analytics or tracking.
>
> Windows only for now (macOS and Linux are next). I'd love feedback on the lessons and the review flow.
>
> Download: https://github.com/Zemphis/Keo/releases/latest — Source: https://github.com/Zemphis/Keo

Post on a weekday morning US Eastern time, and stay around for a few hours to answer comments.

## r/cscareerquestions

Check the subreddit's self-promotion rules first; some weeks only allow it in the weekly threads.

**Title:** `I made a free, open-source app that combines spaced repetition with coding practice for interviews`

> After bouncing between Anki, LeetCode and my own notes while preparing for interviews, I built Keo to do all of
> it in one place: short lessons on DSA, interview patterns and system design basics, quick drills, coding
> problems in C++ or Python (they run offline on your computer), and a daily review queue so you don't forget what
> you learned. Streaks and a daily goal keep it going.
>
> It's free with no ads or tracking. Windows for now: <link>. Feedback very welcome, especially on which topics are
> missing.

## Dev communities

- **dev.to / Hashnode**: a build write-up does better than an announcement, e.g. "Running a C++ compiler in a
  Web Worker: what it took to get clang-in-WASM compiles to 1 second". End with a link to Keo.
- **r/learnprogramming, r/cpp_questions, r/Python**: only where the rules allow project posts; lead with what's
  useful to that community (the offline C++ or Python runner).
- **Lobsters** (if you have an invite): tag `show`, same text as Show HN, shorter.

## After posting

- Answer every comment on day one; note bug reports as GitHub issues straight away.
- Watch Supabase usage (Reports → Database and Auth) for the first week: sign-ups, database size, auth emails per
  hour (the built-in email sender is rate limited; switch to a custom SMTP provider if sign-ups hit it).
- Track downloads from the release's asset download counts: `gh release view --json assets`.
