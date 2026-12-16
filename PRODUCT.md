# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Quizzer is for students preparing for tests with their own course material. The creator uses it for personal study too.

## Product Purpose

Help learners turn notes and course files into useful practice questions quickly. After a quiz, learners should understand what they missed and know what to study next. Both outcomes matter equally.

## Positioning

Learners can generate questions from their own material, combine them with imported or sample question banks, and revisit mistakes from saved attempts. Short-answer questions generated from documents can retain source excerpts for grading.

## Operating Context

A learner might start with lecture notes, generate a quiz, practise under a time limit, then review missed questions before another attempt. A returning learner can resume an unfinished quiz or open a previous attempt in History.

The full workflow must work equally well on phones and computers, including selecting files, writing answers and reading feedback. Saved progress stays in the browser where the learner practised.

## Capabilities and Constraints

- Multiple-choice questions give immediate feedback in the browser. Short answers are saved when the learner moves on or finishes. AI grading can award partial credit and explain lost points.
- Practice can be untimed, timed per question or timed for the whole quiz. Timers keep running when the learner leaves.
- Imported and generated banks, attempts and results are stored in the current browser. A quiz JSON file can transfer questions between devices. It does not transfer attempt history.
- Generation and short-answer grading require configured server functions. Multiple-choice practice and JSON import work independently of those services.
- Original documents stay on the device. Generation sends the learner’s instructions and extracted text to the configured AI provider. Grading sends submitted answers, questions, rubrics and any saved excerpts to Gemini. AI output can contain mistakes.

## Brand Commitments

Use the lowercase wordmark “quizzer” and Canadian English for interface copy. Preserve user-provided text and technical syntax.

## Evidence on Hand

The Python and Caching samples in `src/data/quizzes/` provide real practice content. The quiz format and scoring rules are in `README.md`. Current interface wording lives in `src/locales/en-CA/`.

## Product Principles

- Minimize the steps between choosing study material and answering the first question.
- Make review useful for planning the next study session. Show what went wrong and help the learner find the relevant question again.
- Give learners the same ability to create, complete and review quizzes on a phone as on a computer.
- Explain what is saved locally, what is sent for AI processing and when a result still needs grading.

## Accessibility & Inclusion

Preserve visible keyboard focus, reduced-motion support and screen reader announcements for feedback and status changes. Keep long questions, code and written responses usable on small screens.
