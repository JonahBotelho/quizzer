# quizzer

A practice quiz app built with React, TypeScript, and Vite. Practice bundled, imported, or AI-generated questions and review saved results. Multiple-choice questions are scored in the browser. Optional AI generation and short-answer grading use Vercel functions.

## Run locally

Use Node.js 24 LTS and npm:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite (normally http://127.0.0.1:5173).

For generation or grading, copy `.env.example` to `.env.local` (or use `.env`), fill in the server-only configuration below, and run `npm run dev`. Restart the development server after changing configuration. The preview server serves the static frontend.

To check the Vercel runtime locally, use `npm run dev:full`. This uses the Vercel CLI (installed through npx when needed); its initial setup may ask you to sign in and link a project.

| Environment variable | Value |
| --- | --- |
| `LLM_PROVIDER` | `openai` or `gemini` |
| `LLM_MODEL` | A model supporting structured output, the reference text budget, and 16,384 output tokens |
| `OPENAI_API_KEY` | Required when using OpenAI |
| `GEMINI_API_KEY` | Required for Gemini generation or short-answer grading |
| `GEMINI_GRADING_MODEL` | Gemini model supporting structured output. Set this to enable short-answer grading |
| `QUIZ_GENERATION_PASSWORD` | Optional shared password; leave unset or blank to allow generation without a password |

Keep these values server-only and omit the `VITE_` prefix. Generation availability checks do not call a model.

## Practice

- Choose individual banks or use **Select all** to select the full library, including banks hidden by filters. A dash means some banks are selected. Uncheck **Select all** to clear the selection. Then select 10, 25, 50, or all questions from the selected pool. Shorter pools use every available question.
- Questions are shuffled without repetition. An attempt can include both formats, either from a mixed bank or by selecting banks of different types. Multiple choice gives immediate feedback. A written response is saved when you leave the question or finish the quiz. Saved answers are final.
- **Finish quiz** ends the attempt at any time and scores only answered questions: five correct answers out of five answered earns 100%, even in a longer quiz. Unanswered questions are excluded from the score and mistake review. Finishing without any answers saves an unscored attempt; **Practice again** keeps the original quiz length.
- At finish, Quizzer sends submitted short answers, their questions, rubrics, and any saved source excerpts to Gemini. Short answers earn one, half, or zero points, with feedback when points are lost. If grading is interrupted, open the attempt in History and choose **Grade short answers**.
- Choose no time limit, a per-question timer, or a whole-quiz timer. Timers continue when navigating away, refreshing, or closing the tab; unanswered timeouts count as incorrect. In per-question mode, you can revisit answered or expired questions to review them, with answer choices locked.
- Use the bottom bar to choose a quiz length and time limit, then select **Start practice**. Choose **Whole quiz** for a limit in minutes or **Per question** for a limit in seconds. Select **Apply time limit** to save the setting for this session.
- On phones, the question and answers fill the quiz screen. **Previous** and **Next question** stay visible while long content scrolls. The number strip shows up to five nearby questions on phones and nine on larger screens. Open the question list to filter by missed or remaining questions, browse pages of 20, or jump to a number in a long quiz.
- Opening or refreshing the app shows the practice setup. Choose **Resume quiz** to continue an unfinished attempt, or review completed attempts in History. Use the menu on smaller screens to open History. The score trend shows up to 12 recent graded attempts. The app starts in dark mode and remembers your theme choice.

## Generate a quiz

On phones, the generator fills the screen. Scroll through the form while **Cancel** and **Generate quiz** stay visible.

**Difficulty** defaults to **Medium**. **Easy** mixes recall of key facts with familiar examples that take at most one reasoning step. **Hard** combines several steps and includes trick questions about common misconceptions or exceptions. Both quiz types support all three levels.

Choose **Generate quiz** on the setup screen. Enter a title and learning goals, choose **Multiple choice** or **Short answer**, and set 1–50 questions (default 10). Enter the generation password if prompted. Either type accepts up to five optional PDF, DOCX, TXT, or Markdown files: 10 MiB each, 20 MiB combined, and 100,000 extracted characters in total. Use UTF-8 text files. Extraction reads text only and has a 30-second deadline per file. Encrypted files and wholly scanned PDFs are unsupported.

Original files stay on your device. The title, description, and extracted reference text are sent through the generation server to the configured AI provider. The app does not persist these requests. Both providers are called with `store: false` to disable stored response/interaction resources; this does not override their broader retention policies. See [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data) and [Gemini data retention](https://aistudio.google.com/docs/interactions-overview#data-storage-retention).

The generated quiz is saved in this browser and selected with **All** questions. **Download quiz JSON** creates an importable backup. Questions generated as short answer from attachments save relevant excerpts in the bank and backup for later grading.

Generation makes one model request with no automatic retries, a 120-second deadline, and a 16,384-token output cap. Invalid or incomplete responses are rejected; reduce the material or question count if the configured model reaches its limits. Cancelling stops waiting but may not stop an already-running provider request. AI-generated questions and answers can contain factual mistakes; check them against your sources.

## Quiz files

Choose **Import JSON** to add a local file or **Download sample JSON** for one editable quiz with examples of both formats. Legacy multiple-choice arrays and single-question objects are still accepted.

Use the trash icon on a question bank and choose **Remove bank** to remove it from this browser. Sample banks stay available. Existing attempts and results keep their original questions.

Use a top-level `type` of `multiple-choice`, `short-answer`, or `mixed` and a nonempty `questions` array. A mixed bank can contain one or both formats. Set each question's `type` to `multiple-choice` or `short-answer`. To bundle a bank, add the UTF-8 JSON file to `src/data/quizzes/`.

```json
{
  "type": "mixed",
  "questions": [
    {
      "id": 1,
      "type": "multiple-choice",
      "question": "Which number is even?",
      "options": ["1", "2"],
      "answer": 2
    },
    {
      "id": 2,
      "type": "short-answer",
      "question": "Why is 12 even?",
      "expectedAnswer": "12 is divisible by 2 with no remainder.",
      "rubric": ["Explains divisibility by 2."],
      "excerpt": "An integer is even if it is divisible by 2."
    }
  ]
}
```

Use unique safe-integer IDs within each bank. Multiple choice uses at least two nonblank options and a one-based answer. Short answer uses a nonblank expected answer (up to 1,000 characters), 1–8 rubric criteria (250 characters each), and an optional source excerpt (1,500 characters). Short-answer questions and submitted responses are capped at 2,000 characters each.

For questions containing code, replace the `question` string with an ordered array of blocks:

```json
[
  { "type": "text", "text": "What does this print?" },
  { "type": "code", "code": "const total = 4 + 3;\nconsole.log(total);" }
]
```

Code preserves supplied whitespace and is displayed literally, never executed. Options remain plain strings.

Bundled filenames are stable bank identifiers. When adding a bank to the deployment, allow its file in `.gitignore` and add its display name to `src/locales/en-CA/bank-names.json`. Invalid banks are excluded with an error. Saved attempts retain their original questions.

## Saved data and limitations

Progress, results, imports, and generated banks are saved in the current browser profile and origin. When grading short answers, Quizzer sends the relevant question data and responses to Gemini. AI grades and feedback can vary and are intended for practice. Clearing browser storage removes saved data. If storage fails, the app works in memory until the tab closes or refreshes.

This is a practice tool: answers are included in the browser and timers rely on the device clock. Serve it over HTTP(S); offline/PWA support is not included.

## Validate

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit
```

Unit/integration tests live in `src/tests/`; browser tests live in `e2e/`. Playwright builds the app and starts its own preview server on port 4174, which must be free.

Generation and grading tests mock model calls. To smoke-test a configured provider, run `npm run dev`, generate a small short-answer quiz from a reference file, and finish it with a complete answer, a partial answer, and an incorrect answer. Check the points and feedback against the source. Live requests use your API budget.

## Deploy

For generation or grading, deploy as a Vite project on Vercel and set the server environment variables above. `vercel.json` enables Fluid Compute and gives each function 180 seconds. Confirm both API routes reach their functions.

Before enabling public AI access, configure Vercel Firewall rate limits for **POST `/api/generate-quiz`** and **POST `/api/grade-quiz`** on each accessible deployment. Use source IP and a **429** response. Start with **10 requests per 60 seconds** per endpoint. Grading sends at most 10 submitted short answers per request. See [Vercel WAF rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting).

`npm run build` creates `dist/` for static HTTP(S) hosts. Static deployments support imports, multiple-choice scoring, and saving short answers locally. Gemini generation and grading require their server functions.
