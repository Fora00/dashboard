# Dashboard — Roadmap

> **For any AI model or human continuing this project:** status and order live
> in the Things project "🛣️ Roadmap Dashboard" (id in the local `CLAUDE.local.md`, area 🔧 Admin, from
> 2026-12-07); this file holds the details and briefs each to-do points to. When you
> finish (or start) a task, update the checkboxes and the notes below, and keep
> the conventions intact. Commits must **never** list an AI as author or
> co-author.

## What this is

A personal dashboard (PWA) on GitHub Pages, the entry point for small
projects: local-first in IndexedDB, Supabase sync on top, an email whitelist
(the owner plus guests invited per project). Code map: `docs/ARCHITECTURE.md`.

## Workflow — model delegation

Who does what: **`WORKFLOW.md`**; hard rules for agents: **`CLAUDE.md`**.
Tasks tagged **[opus]** go to `opus-builder`, **[sonnet]** to `sonnet-builder`.

Rules for writing tasks here: every unchecked task carries a model tag; a task
must be self-contained (goal, files to touch, pattern to copy, acceptance
criteria live in or next to the checkbox). The orchestrator reviews worker
output, runs `npm run build`, and owns commits and anything touching the hosted
Supabase project (`db push` / `config push` are never done by workers).

## Conventions (do not break)

- **Stack:** Vite + React + TypeScript, Tailwind v4 (via `@tailwindcss/vite`),
  React Router (**HashRouter** — required for GitHub Pages), Dexie (IndexedDB),
  `vite-plugin-pwa`.
- **Shared components** go in `src/components/` — dump anything reusable there.
- **Each project** is a folder in `src/projects/<id>/` with its own route in
  `src/App.tsx` and an entry in the registry `src/lib/projects.ts` (the home
  page renders the registry).
- **Shared data:** one Dexie db in `src/lib/db.ts`. All projects read/write it,
  so projects can use each other's data (see `Home.tsx` reading file stats).
- **Mobile-first:** everything must be usable on iPhone/iPad; min touch target
  ~40px; respects safe-area insets (see `index.css`).
- `base: '/dashboard/'` in `vite.config.ts` must match the GitHub repo name.
- Verify with `npm run build` before committing.

## Archived sections

Fully-done sections live in `docs/ROADMAP_ARCHIVE.md` (not needed to start work): every `##` section of the roadmap with no open task. Last moved there 2026-12-14 (F1): Project 10 — links, ▶ Resume here, Icons: app icon and per-project icons, Engineering quality, Siti 🌐, Sync opt-in per project, Habits and Life, 1 December, Import hub: one check page for every import, Engine attention: where the weeks go, per Life Engine. Moved 2026-12-31 (RV4): Full audit, Audit
2026-11-18, Strumenti 🧰, Semplificazione (KISS), Refactor per progetto, the
finished subsections and the done items of the sections below (under the same
heading plus "done items").

## Project 13 — Learning 🎓 (courses engine; courses: Full Stack Interview Lab, Python, Database, API, Disegno, Spagnolo, Francese, Tedesco, Russo)

Handoff 2026-10-22. Generic course engine in `src/projects/learning/`: content
is static bundle data (`courses/<id>/index.ts` + one line in `courses/index.ts`),
only the learner's state is in Dexie (`learningQuiz`, `learningCards`,
`learningPractice`, Dexie v21, keyed `courseId:moduleId:itemId`). Synced owner-only
(`learningSync.ts`, `learning_*` tables, `is_owner()` RLS, Dexie keys use stable
per-item ids from the course data, never positions). Course HTML is rendered through an allowlist
parser (`html.ts` + `HtmlText.tsx`), never `dangerouslySetInnerHTML`.

- [ ] L7 JS/TS versions of the Python (Celery/Django) examples in the generic
      modules [sonnet, optional].
- [ ] L16 **Content debt** [sonnet, each S]: quiz bias + short explanations DONE 2026-11-30 for backend-interview-lab
      (66% → 9%), python (76 → 21), databases (86 → 29), api (86 → 23); 166 short explanations → 0; `npm run
      learning:bias`. Round 2 DONE 2026-11-30: longest 18/21/29/23%, shortest 26/31/29/27% (ratchets tightened in
      courses.test.ts); ~410 `<code>` spans; 216 `<pre>` blocks wrapped to ~45 chars (ASTs checked; 6 long lines
      left in backend-interview-lab, python-path senior Redis lock block skipped); `dbtest:q5` rewritten
      (assertNumQueries). Round 3 DONE 2026-12-18: 12 bare commands wrapped in `<code>` (all options of a quiz alike, bias unchanged); examples RUN in a scratch venv/npx: FastAPI app (TestClient + uvicorn), HTTPie (JSON `:=`, header, `--form`, `--download`), Schemathesis 4 (`run … --checks all`), Bruno CLI 4.4 (the `.bru` with assert/script/tests, `-r`, `--env`, `--env-var`, `--reporter-junit/-html`, `--csv-file-path`), Newman 6 (`-e`, `-d`), Celery task (eager: retry, idempotency guard), pyproject (pip resolve); fixed: Newman `htmlextra` needs `newman-reporter-htmlextra`, Bruno `--output/--format` still exist (not deprecated). Not run: grpcurl (binary download not allowed in-session; syntax is the standard one), Django snippets. Open: content gaps (below). Original: the correct quiz option is the longest in ~85% of the
      new questions and ~43/70 explanations are under 6 words (pad the wrong options, explain why
      the tempting distractor is wrong); wrap commands in `<code>` on cards; shorten `<pre>` lines
      over ~45 chars (iPhone width) by putting comments on their own line; examples never run:
      HTTPie, Newman, grpcurl, Schemathesis, `.bru`, FastAPI/Django/Celery snippets. Known content
      gaps: DRF in depth, WebSocket/GraphQL server side, behavioural interview, MySQL/SQLite
      differences, API gateway/CDN, designing a whole API end to end, file uploads.
- [ ] L19 **Language courses: reach >= 90% accuracy and phonetics** [sonnet builders + sonnet reviewers],
      PRIORITY (owner, 2026-11-14): first make A1-A2 solid in all three languages (accuracy and phonetics
      >= 9/10 on the A1/A2 modules, A1-A2 completeness against the CEFR A1-A2 syllabus >= 90%), B1-B2 after.
      Plan: de A1-A2 fixes + course-wide notation sweep (DONE 2026-11-14: ng never split, É:/È: kept and applied to B,
      j = J, CAPS = stress, glottal stop ʼ, `tedesco/respell.test.ts`; log `council/de-a1a2-fixes.md`) ->
      de A1-A2 re-review (DONE: accuracy 96/100, phonetics 9/10, completeness 89%, B 2, C 14; report
      `council/de-a1a2-review-r2.md`) -> round-2 fixes + gaps (DONE, log appended to `de-a1a2-fixes.md`) -> delta review r3 (DONE: de A1-A2 accuracy 97/100,
      phonetics 9/10, completeness 99%; its B/C fixes applied by the orchestrator; `council/de-a1a2-review-r3.md`) -> fr A1-A2 review r2 (DONE: accuracy 95/100, phonetics 9/10,
      completeness 83%, 93% with drafts; `council/fr-a1a2-review-r2.md`) -> fr fixes + drafts wired as `franceseC`
      + gaps (DONE, francese now 36 modules, log `council/fr-a1a2-fixes.md`) -> fr delta review r3 (DONE: fr A1-A2 accuracy 95/100,
      phonetics 9.5/10, completeness 99%; its 2 B fixed by the orchestrator, C items open in `council/fr-a1a2-review-r3.md`) -> fr A1-A2 re-verify + gaps (feminine rules, irregular presents, pronominals,
      geography prepositions, quantifiers, liaison/e muet/intonation = drafts fr-pron2/determinants/geo-reggenze)
      -> A1-A2 completeness check for all three. es A1-A2 already passed (round 2).
      A1-A2 GOAL MET 2026-11-15: de 97/100, 9/10, 99%; fr 95/100, 9.5/10, 99%. Open C items in
      `de-a1a2-review-r3.md`, `fr-a1a2-review-r3.md`. B1-B2 work below (a-f) continues from here.
- [ ] L20 **Russian A1** (owner, 2026-11-14): course `russo` BUILT 2026-11-14 (check + build green),
      15 modules, groups a1/voc/drill; review r1 DONE (accuracy 88/100, phonetics 8/10,
      completeness 74%, A 4 B 13 C 20; `council/ru-a1-review-r1.md`); fixes DONE (log `council/ru-a1-fixes.md`,
      all A/B, 19/20 C, gaps closed inside the 15 modules); review r2 DONE (accuracy 95/100,
      phonetics 9/10, completeness 99%, B 2, C 22; `council/ru-a1-review-r2.md`); polish of its B/C DONE
      (log `ru-a1-fixes.md` Round 2). Open: real-device look [owner]; A2 later if wanted. Gaps left by the builder:
      ordinals/dates, genitive/dative/instrumental beyond chunks, imperative only as chunks.
      Spec: Cyrillic with stress marks + Italian-based respelling (reduction
      shown), `russo/respell.test.ts` (stress mark + syllable/CAPS check). Then accuracy + phonetics review
      to >= 9/10 as in L19.
- [ ] L21 **Shared vocabulary across languages** (owner, 2026-11-14; decided 2026-11-15): inside Learning,
      route `/learning/vocabolario`; dictionary (Italian word -> es/fr/de/ru side by side with the course
      notation, gender, example; search + theme/level filter) + flashcards per theme choosing the languages.
      Words: a NEW curated list, ~600-1000 frequent A1-A2 words by theme, same respelling legends as the
      courses, reviewed. Progress reuses `learningCards` (courseId `vocabolario`, moduleId = theme, itemId =
      `<wordId>.<lang>`): no migration, already synced owner-only.
      - V1 DONE 2026-11-15: `learning/vocab/` (types, index, progress, store, VocabPage,
        vocab.test.ts), themes persone-famiglia 40 + cibo-bevande 41, Learning home card, route
        `vocabolario/*`. Then (owner) a simple search (`vocab/search.ts`, accent/stress-insensitive,
        Italian + selected languages) + part-of-speech chips + "Pronuncia" screen
        (`/learning/vocabolario/pronuncia`, the courses' PRON_SHORT + PRON_FULL). No level filter.
      - V2/V3 replaced by the atomic queue below (one theme per task).
- [ ] L22 (PAUSED 2026-12-27, see RV18) **Languages: atomic queue** (owner, 2026-11-15; REPLACES the big rounds of L19 a-f, L20 next steps,
      L21 V2/V3, which burned too many tokens). Things (owner, 2026-12-18): ONE to-do per language under the Learning
      heading (Arabo A1, Tedesco, Francese, Spagnolo, Russo, Vocabolario e parole), its pieces (AR3…, DE1…,
      VO1…) as the CHECKLIST; tick the item when a piece is done, complete the to-do when its checklist is.
      The old parents L19, L20, L21, L22, L24 were completed there and stay open here only as the briefs.
      Rules:
      1. One task = one module (or one vocab theme, or one fix list), one language, done interactively in the
         main session: no reviewer fan-out, at most one worker. Stop after each task; the owner picks the next.
      2. Nothing breaks: only that module's file(s) change; `npm run check` + `npm run build` green and the
         language's respell test passing BEFORE the task is ticked. If it can't be made green, revert it.
      3. The >= 90% rule: on the touched module, accuracy >= 9/10 and phonetics >= 9/10 (one inline review
         against `council/rubric.md` and the course legend, score written down), and nothing the owner
         asked for is lost (local-first, mobile-first, course notation, no IPA in the UI).
      4. Log: one line per task appended to `council/<lang>-atomic.md` (module, score before/after,
         fixes); tick the task here with the score. Commit only when the owner says so.
      Per language (in order; ids are module ids):
      - **de** (B1-B2 accuracy review was never finished): DE1 C items of `de-a1a2-review-r3.md`; then one task
        per module: DE2 de-plusquam, DE3 de-konj2, DE4 de-passiv, DE5 de-konj1, DE6 de-konnektoren,
        DE7 de-registri, DE8 de-nebensaetze2, DE9 de-relativ, DE10 de-aggettivi, DE11 de-varianti,
        DE12 de-falsiamici, DE13 de-esame, DE14 de-voc-lavoro, DE15 de-drills (open B list in L19 a).
      - **fr** (A1-A2 met, B modules fixed in round 1 but never re-verified): FR1 C items of
        `fr-a1a2-review-r3.md`; then FR2 fr-subj1, FR3 fr-subj2, FR4 fr-trapas, FR5 fr-cond, FR6 fr-passiva,
        FR7 fr-relatifs, FR8 fr-connecteurs, FR9 fr-registres, FR10 fr-variantes, FR11 fr-falsiamici +
        fr-falsiamici2, FR12 fr-esame, FR13 fr-voc-lavoro, FR14 fr-drills.
      - **es** (met: 96/100, 9/10, 91%; only margin work): ES1 owner choice on the `dr` cluster; ES2-ES4 thin vocab
        themes to >= 40 words, one module each (es-voc-vita, es-voc-viaggi, es-voc-lavoro); ES5 lenition drill;
        ES6 b/v + g/j spelling rules + abbreviations.
      - **ru** (A1 met: 95/100, 9/10, 99%): RU1 C items of `ru-a1-review-r2.md`; RU2 ordinals/dates inside
        an existing module; A2 only if the owner asks, one module per task.
      - **vocab** (L21): VO1 review persone-famiglia, VO2 review cibo-bevande (each: 4 languages, >= 9/10);
        then one new theme per task (~40 words, same format, `vocab.test.ts` green), owner picks the theme.
      - **all**: the Wiktionary IPA cross-check (L19 f) in batches of 50 words per language per task.
      5. Vocabulary is ONE source (owner, 2026-11-15): every language keeps its words in
         `courses/<lang>/words.ts`; course tables are built from it and Vocabolario reads it, so a course
         task that adds words updates Vocabolario automatically (no script). Words are linked across
         languages by a shared id; a word missing in some languages still shows, with "—" for the gaps,
         and a test lists the gaps (not a failure) so filling them becomes a task.
      - **words** (do first, then the language queues): WS0 [opus, M] engine: the `words.ts` format (id, it,
        w, pron, g, pl, theme, note, ex), `vsecW(heading, ids)` that renders a course table from it,
        Vocabolario merging the four lists by id (one lazy chunk per language, theme files become metas
        only), the two existing themes converted, gap report test; check + build green, the page looks
        the same. Then one task per course vocab file, moving its `vsec` rows into `words.ts` with ids
        (de: a, a.2, b.1, b.4, b.5; es: b.4, c.4, c.5; fr: b.4; ru: its voc modules get rows first). Each
        move keeps the rendered course table identical (test compares the HTML before/after).
        WS0 DONE 2026-11-15: `courses/<lang>/words.ts` + `vsecw.ts`, `courses/vocabTable.ts`
        (`vtable`, `tableRow`, `groupRow`), `vocab/merge.ts`; theme files removed (metas in `vocab/index.ts`,
        counts derived); 81 words moved with ids unchanged; gap report printed by `vocab.test.ts`.
        Move rules learned on the first move: list rows ("null, eins, zwei, drei", "Deutschland, Deutscher")
        are SPLIT into one entry per real word and rendered as a group row (`vsecW` row = id | id[], joined
        with ", "); every word gets a real theme (`dai-corsi` only as a last resort); `t` only where the table
        form differs; run `npm run format` before check.
        - [x] de `a.ts` (2026-11-15): 3 tables, 55 new de-only ids, themes `saluti`/`numeri`/`paesi` added.
          Gap report: es/fr/ru 81/136, de 136/136.
        - [x] de `a.2.ts` (2026-11-15): 4 group rows, 10 new ids, theme `domande`; gap es/fr/ru 81/146.
        - [x] de `b.1.ts` (2026-11-15): 2/8 tables moved (6 are sentences/phrases, stay `vsec`), 17 new ids,
          2 reused, themes `connettivi`, `aggettivi`; gap es/fr/ru 81/164. Rule: sentence tables stay `vsec`.
        - [ ] de `b.4.ts` (12) - [ ] de `b.5.ts` (24): PAUSED (owner, 2026-11-15: "too deep on German").
          The b.4 attempt was stopped and fully reverted (b.4.ts restored byte-identical from the pre-move
          snapshot, its words.ts entries and themes removed). Next: other languages, not more German.
          Workers must never use `git stash`/`checkout` on files with uncommitted work.
        - [x] Gaps filled (owner: "fill for all languages the vocabulary we have until here", 2026-11-15):
          es, fr, ru each +83 entries -> all four languages 164/164, 0 missing. Course respellings copied
          where the course has the word. Fixes by the orchestrator: unstressed one-syllable pos 'x' words
          may stay lowercase (que [ke]/[kë]) instead of fake CAPS; ru `respell.ts` learned что -> што and
          мно́го (so что = [SHTO] like the course, molto = мно́го). Not yet reviewed (VO-review tasks).
        - [ ] es `b.4.ts`, `c.4.ts`, `c.5.ts` - [ ] fr `b.4.ts` - [ ] ru voc modules (rows first)
      Session notes (owner chat, 2026-11-15), the decisions behind L21/L22:
      - Vocabolario V1 had to "just work": search dropped, then brought back simple (accent-insensitive
        search, part-of-speech chips) with a Pronuncia recap reusing the courses' legends.
      - Big multi-reviewer rounds cost too many tokens -> atomic per-language tasks, interactive, each one
        green and >= 9/10 on what it touches (rules 1-4 above).
      - Every language updates its own vocabulary and the cross-language Vocabolario follows automatically
        -> one source per language (`words.ts`, rule 5), chosen over a generator script; words missing in
        some languages are shown with "—", never hidden.
      - Owner asked whether languages should become their own project. Answer: not now. The course engine,
        progress tables and sync belong to Learning; splitting means a cross-project refactor mid-migration.
        Cheaper: a "Lingue" group on the Learning home (4 languages + Vocabolario), optionally a home tile
        deep-linking to it. Revisit when languages get their own features (audio, conjugation tables, one
        review schedule across vocabulary), after moving the engine to `src/lib` (Learning refactor).
        DONE 2026-11-17, generalised for all of Learning: `courseGroups` + `group` per
        meta in `courses/registry.ts` (Sviluppo, Creatività, Lingue; Vocabolario is a group extra in
        `Learning.tsx`), collapsible sections remembered per device, test: every course in a known
        group, no empty group. Home tile deep-linking to Lingue: not done (optional).
      - Lost in WS0: the comments inside the two old theme files (untracked, deleted after conversion);
        data verified identical against the morning build.
      do in this order, one language at a time, reviewers write their report incrementally:
      - a) `tedesco` accuracy: finish the review from `de-plusquam` on (14 modules, status header and line
        numbers in `docs/learning-drafts/council/de-accuracy-r1.md` + `de-dump.txt`), then fix. Open B findings:
        numbers skip 15, noun-gender exceptions, am-Progressiv, dative prepositions list, sein verbs in Perfekt,
        "am größten" vs -esten rule, `damit` wording, `ich käme` note;
      - b) `tedesco` phonetics: fix the "ng" rule (legend says no g, ~90 transcriptions spell it), unify
        `È:`/`É:`/`E:` and `J`/`I` between `tedesco.a*` and `tedesco.b*`, stress-mark case, the listed wrong
        respellings (Dusche, gehabt, Hähnchen, Gymnasium, Städte, Metzger, England, des, Ihrer, Billett), add
        intonation, rhythm, glottal stop and separable-verb stress to `de-pron`; then re-review;
      - c) `spagnolo` DONE 2026-11-07 (round 2: accuracy 96/100, phonetics 9/10, reports `es-*-r2.md`, A/B fixed;
        open choice: `dr` cluster written plain `d`); `francese` still to do. `spagnolo` and `francese`: re-verify accuracy and phonetics on the fixed text (only changed modules),
        fix, repeat until both >= 9/10;
      - d2) `spagnolo` DONE 2026-11-07: +2 modules (es-tempolibero, es-cultura; `spagnolo.c.5.ts`, 37 total) and gap fixes in
        es-trapas (futuro/condicional perfecto), es-porpara (a personal, reggenze), es-drills (L2->IT), es-esame
        (DELE scoring, indicative); review `es-new-review.md` (accuracy 95/100, phonetics 9/10, A/B fixed). Completeness
        MEASURED 2026-11-07 (`es-completeness-r2.md`): 73/80 = 91.3% (A+B 54/60 = 90.0%; R1 70.0%); thin margin, with the
        R1 denominator error (28 B lines) it is 90.1%; below 1: 14 vocab themes (0.5 each), lenition drill, b/v g/j rules, abbreviations;
        NEXT for es (margin is thin, optional): expand the 14 thin vocab themes of es-voc-vita/viaggi/lavoro to >= 40 words
        + mini-dialogue + exercises (6 themes = +3 points); lenition drill (b/d/g, final and aspirated s); b/v and g/j
        spelling rules + abbreviations; more idioms/proverbs exercises (quiz); then fr and de as in a)-d);
      - d) `spagnolo` DONE 2026-11-07: 6 modules reviewed twice and wired as `spagnoloC` (35 modules, incl. new
        es-natura; reviews `es-drafts-review*.md`); es completeness not re-measured. fr/de still to do.
        Original text: measure completeness again (all three) and write the missing modules; drafts (es now moved) in
        `docs/learning-drafts/` (`spagnolo.c.*.ts`, `francese.c.*.ts`; es indefiniti/relativi/cambi/numeri/
        funciones/natura, fr determinants/ortho-lecture/geo-reggenze/natura); wire in as `<lang>C` after review.
        German completeness never measured;
      - e) automated test that the respelling convention is uniform across a language's halves;
        `spagnolo` DONE 2026-11-07: `spagnolo.respell.ts` (+ test) derives the respelling from the spelling and
        checks `word [pron]` pairs; found and fixed `CU` for k (c = ch in the legend) and initial `r` without `rr`;
      - f) no native speaker available, so check pronunciation mechanically [sonnet, M]: for the ~300 most
        frequent words per language take the IPA from Wiktionary, convert it to the expected respelling by the
        language legend, and diff it against the course `[ ]` (stress, vowel length, sounds); fix the
        discrepancies. Optional [owner]: listen with macOS `say -v <voice> "<word>"` (voices installed in System
        Settings) and compare. Exam data (DELE, DELF, Goethe/ÖSD durations and points) stays "indicative": check
        it on the official sites;
      Known content gaps: es -mente adverbs beyond nomi, dequeísmo, idioms; fr proverbs, ordinals in their own
      module; de see a).
- [ ] L24 (PAUSED 2026-12-27, see RV18) **Arabic A1** [sonnet builder per module, orchestrator reviews] (owner, 2026-12-18; decided the
      same day): new course `arabo`, Modern Standard Arabic (MSA, not a dialect), CEFR A1, group `lingue`,
      built one module per task under the L22 rules (one module, interactive, check + build + respell test
      green, inline review >= 9/10 accuracy and phonetics, one line in `council/ar-atomic.md`).
      Reference implementation: `courses/russo/` (index.ts, a/b/c module files, pron.ts, respell.ts +
      respell.test.ts, words.ts, registry entry in `courses/registry.ts`). Spec:
      - Script: Arabic letters WITH full harakat (fatha, kasra, damma, sukun, shadda, tanwin) on every course
        word, followed by an Italian-based respelling in `[ ]`, stressed syllable in CAPS, no IPA in the UI.
        Legend (pron.ts, fixed in AR1): long vowels doubled (aa/ii/uu), emphatics and ḥ with a dot under
        (ṣ ḍ ṭ ẓ ḥ), ʿ = ʿayn, ʾ = hamza (not written word-initially), th/dh, kh, gh, q; pausal forms.
        RTL: no markup; the browser's bidi handles mixed lines and an `@font-face` unicode-range in
        `src/index.css` scales Arabic glyphs up (harakat readable on iPhone).
      - `arabo/respell.test.ts`: every `arabic [pron]` pair has harakat, vowel count = syllables, one CAPS
        syllable, consonant skeleton matches (shadda = doubled consonant).
      - Audio: none, as for Russian: point to the iPhone Arabic voice (Accessibilità > Contenuto letto ad
        alta voce > Voci > Arabo).
      Tasks (one each; the owner picks when to go on):
      AR1 course skeleton (index.ts, registry entry, pron.ts legend, respell.ts + test) + module Alfabeto
      (28 letters, 4 forms, sun/moon letters, harakat, tāʾ marbūṭa, alif maqṣūra) DONE 2026-12-18 (`ar-alfabeto`,
      9/10 + 9/10; emphatics written with a dot under: ṣ ḍ ṭ ẓ ḥ; log `docs/learning-drafts/council/ar-atomic.md`);
      AR2 pronuncia (emphatics, ʿayn/ḥāʾ, hamza, stress rules, assimilation of al-) DONE 2026-12-18 (`ar-pron`,
      9/10 + 9/10);
      Plan widened 2026-12-18 (owner: "what do we need to reach A1"): demonstratives, possessive suffixes,
      prepositions / there is / to have, prices, days-months-dates, frequent verbs, future, colours-clothes-
      weather and reading without harakat added after a check against a CEFR A1 syllabus. Things: checklist of "Arabo A1":
      AR3 saluti e presentazioni (nome, provenienza, nazionalità); AR4 pronomi + frase nominale (no "to be" in the
      present) + dimostrativi (هٰذَا هٰذِهِ); AR5 nomi: genere, articolo al-, plurale sano + the commonest broken
      plurals as vocabulary; AR6 aggettivi (agreement) + iḍāfa + suffissi possessivi (كِتَابِي); AR7 preposizioni,
      «c'è» (هُنَاكَ), «avere» (عِنْدِي, لِي); AR8 numeri 0-100, prezzi, ora; AR9 giorni, mesi, date, espressioni
      di tempo; AR10 presente (muḍāriʿ) dei verbi regolari; AR11 verbi frequenti (volere أُرِيدُ, piacere أُحِبُّ,
      potere, andare: weak/hollow verbs as chunks); AR12 passato (māḍī); AR13 domande e negazione (lā, mā, laysa,
      lam as chunk) + futuro con سَـ / سَوْفَ; AR14-AR17 vocabolario per temi (famiglia e casa; cibo, ristorante,
      negozio; città, trasporti, indicazioni; colori, vestiti, meteo) into `arabo/words.ts`, wired to Vocabolario
      (L21) as a fifth language from AR14; AR18 dialoghi; AR19 leggere senza vocali (signs, menus, short messages:
      the same words unvocalized, respell test exempt for those marked as such); AR20 esame/ripasso A1;
      AR21 check of A1 completeness against the CEFR A1 syllabus (>= 90%) as for Russian (L20).

- [ ] L25 (AFTER two weeks of Ripasso, see RV18) **Course "Dal lavoro" from the private vault** (owner, 2026-12-23): work notes with questions become
      lessons + flashcards in Learning, updated by a push of the vault repo, no Mac and no tap. NOT STARTED.
      Not R6 (authoring the bundled courses in Markdown) nor R7 (vault links of the bundled courses).
      **Hard rule: this repo and the site are public, the vault is private.** No vault text, title or path in
      this repo (fixtures and tests use made-up articles), in the bundle, or in CI logs.
      Decided: one module per article; only articles with a `## Recall` section (opt-in); content stays in
      English; no quiz in v1; Ripasso owns the schedule. Out of scope: grades from the vault's `/recall` command,
      the weekly job that looks for new lessons. Decide on both, and on quizzes, after two weeks of use.
      Contract, one JSON object per article (fix it first, a and b both depend on it):
      `{ id, title, group, position, lesson, cards: [{id, front, back}], practice: [{id, question, answer}], hash }`.
      `id` = article slug, `[a-z0-9-]`, <= 60 chars, unique (the export fails on a clash); it is the moduleId of
      the progress rows, so renaming an article restarts it. Card id = the id `recall.py` already computes (path +
      question): editing an answer keeps progress, editing a question restarts that card.
      - [ ] a) **Private channel** [opus, M]: migration with table `learning_vault_modules` (contract columns,
            `updated_at`), RLS select `is_owner()` only, no client writes. RPC `replace_vault_modules(token,
            modules)`, security definer, `search_path` set, callable by anon: compares the token with a stored
            HASH, validates shape and sizes, upserts rows whose `hash` changed, deletes the missing ones, all in
            one transaction. Refuses an empty set, or one that would delete more than half of the rows, unless
            `force`. The token can do only this; never put the service role key in the vault's CI. How the owner
            sets and rotates the token goes in `docs/`. Orchestrator only: `db push --dry-run`, push, `db:types`.
      - [ ] b) **Export from the vault** [sonnet, M] (in the vault repo, following its CLAUDE.md): script next to
            `recall.py`, reusing its card parser. Markdown -> only the tags of `engine/html.ts`: `##` -> `h3`,
            `###` -> `h4`, code -> `pre code` escaped, tables in `div.tblw`, callouts -> `div.say`, task lists ->
            `ul`. `a` is not allowed: external links become text plus the bare URL; `[[links]]` become their label.
            Drop frontmatter, the back link and the `## Recall` / `## Practice` sections from the lesson. Practice
            = `> [!practice]- question` callouts, same shape as `[!qa]`. Group = area from the folder (IA and
            Claude Code, frontend, backend, tooling, computer science). `--dry-run` prints counts and sizes only.
            GitHub Action on push to main touching `knowledge/**`: tests, export, RPC call, token in a repo
            secret; logs counts, never content. Then write the 5 exercises of the vault's "Agentic AI Learning
            Path" as practice in its 5 articles.
      - [ ] c) **Course in the app** [opus, L] (after a): Dexie table `vaultModules` (new version), filled by a
            read-only pull on start / online / foreground, pattern `refreshGrants` + `startLearningAccess` in
            `src/lib/learningAccess.ts` (no outbox; any failure keeps the cache; fetch ids + hashes first, then
            only the changed rows). Cleared with the private data and on account switch (`privateData.ts`,
            `claimLearningRows`); skipped by the backup (`backup.ts`, it is a cache).
            Course id `dal-lavoro`, group `sviluppo`, listed only when the table has rows; it must not be grantable
            on /sharing. `courseMetas` is static and `loadCourse` caches for the whole session: make both accept
            this one runtime course and refresh it after a pull. Users to check: `useCourse`, `engine/access.ts`,
            HomePage, TodayBlock, OfflineDownload, `useVisibleCourses`, `review/content.tsx`, search, WeekBody.
            Empty tabs (quiz, sometimes practice) are hidden for a module without them, and progress does not count
            them. Progress and Ripasso reuse the existing `learning_*` tables unchanged; rows of a removed card
            stay stored and are not shown or counted.
      - [ ] d) **Check and docs** [sonnet, S]: ARCHITECTURE (table, who can see it, the channel), COURSES.md
            (runtime course), OFFLINE.md.
      Acceptance: a vault push shows up in Learning after the next foreground with nothing to do by hand; lesson,
      cards, practice and Ripasso work in airplane mode on the iPhone; a guest and a signed-out new device see no
      trace of the course; editing an article keeps its progress; a wrong token changes nothing; `npm run check`,
      e2e and `npm run build` green; a search of `dist/` for a real article title finds nothing.
      Order: contract -> a and b (parallel) -> c -> d.

### Learning refactor (proposal 2026-11-05; R3 done 2026-11-06, the rest not built)

Why: the engine was written for one course; there are now five, with different needs (quiz
and cards, drills, checklists and photos). Pain points seen in this session: the course helpers
live in a file named `python-path.helpers.ts` yet serve three courses; invariants are checked by
three separate test files; all courses ship in one 645 KB chunk (`ProgressBar-*.js`); the quiz
locks after the first answer and "Rifai" wipes the correct answers too; cards have no review
schedule; authoring means HTML inside TS strings (escaping `\\`, `&lt;`, `${`).
Order: R1, R2 first (cheap, safe), then R5a/c/d (quick wins), R3, R5b, R6, R7, R8.

- [ ] R4 **Unified item model** [opus, M, optional]: `PracticeItem` and `QuizQuestion` carry optional
      bolt-ons for drawing (`checklist`, `modelFig`, `fig`, `optionFigs`, `minutes`). Replace with a
      discriminated union of item kinds and a per-course `progressModel` (single bar vs "Sapere/Saper
      fare") so `progress.ts`, `CoursePage` and `ModulePage` stop special-casing. Needs a Dexie
      read-compat check: row keys `courseId:moduleId:itemId` must not change.
- [ ] R6 **Authoring in Markdown** [opus, L, optional] (owner, 2026-11-17: skipped for now; content is AI-written): `scripts/learning/md2course.mjs` turns
      `content/<course>/<module>.md` (front matter + sections for lesson, quiz, cards, practice) into
      the TS data using the same allowlist, so no escaping and diffs are readable; the existing TS
      courses stay valid. Do only if more courses are planned.
- [x] R7 **Vault links as data** [sonnet, S] **DONE 2027-01-02** (not yet tried on real devices; text that was more than a link is kept in
      `notesTip`; the check also covers the courses' `references` into the vault): replace the free-text `vault` HTML by `notes: string[]`
      (vault-relative paths, shown as plain text) and add `npm run courses:vault-check` that verifies
      the notes exist; runs on the owner's Mac only, never in CI (the vault never leaves the Mac).

## Home grid — stars, usage ordering, sort selector

**Shipped live 2026-09-10** (commits `849857a` localStorage fix, `6497466`
links tags, `eb03216` home ordering; Pages deploy run 34451623653 green,
https://fora00.github.io/dashboard/ serving the new bundle).

Added 2026-09-10. **Local-only by design** — no Supabase table, no migration,
no `*Sync.ts`: open counts are inherently per-device. Accepted tradeoff: stars
do NOT carry across devices (see the follow-up below).

### Show / hide per project (added 2026-09-28)

Hiding is a per-device **view preference**, not deletion or permission:
data, routes and sync are untouched, and a hidden project's URL still opens.

- [ ] **Life 🧭** (2026-12-02 F1: built long ago; only owner checks remain open below: Things `list-id` on a real
      send, Send to Things from the iPhone PWA, canceled to-dos in the Logbook pass) — spec in `docs/HANDOFF-life.md`, design agreed with the
      owner 2026-09-28: synced with `is_owner()` RLS, plan (`life_weeks`)
      split from the log (`life_entries`), stable ids, Things via
      `things:///json` (Inbox fallback verified), import link
      `#/life/import?d=…` opened on the Mac.
  - [x] Recap card [sonnet-sized, done 2026-10-15]: optional `plan.recap`
        (validated, diffed, exported, kept on hand-edit), read-only
        `RecapSection` under Trackers: bars per week for the minimum, a step
        line for a metric, criterion pips, calm single hue. Plus a
        read-only Month view (owner asked 2026-10-15), no stored decision. Spec in
        `docs/HANDOFF-life.md`.
  - [x] Phase 1 [opus], done 2026-09-28:
        - migration `20260928120000_life.sql` (`life_weeks` + `life_entries`,
          all eight policies `is_owner()`, CHECKs mirrored by `LIFE_CAPS`,
          realtime);
        - Dexie v11 and `src/lib/lifeSync.ts`;
        - engine `upsertMany`;
        - pure `src/projects/life/model.ts`: validator, diff, `summarizeWeek`,
          Things URL, export, import link.

        Verified with throwaway scripts: model over three timezones, a
        v10→v11 upgrade on fake-indexeddb, the migration on PGlite with a
        guest denied at every operation. Design notes:
        - `life_weeks` has `id` = the week's ISO date, because the engine
          addresses rows by `id`.
        - Keyed toggles are never deleted, only set false, so a delete can't
          lose to a stale update.
        - The export's JSON block is `{ plan, entries }`.

        *Applied 2026-09-28* by the owner, after restoring the project
        from a free-tier auto-pause (`status: INACTIVE`, which makes
        `db push` fail with "login role status 544 … connection timeout").
        `migration list` shows all ten migrations local and remote, and
        `npm run db:types` regenerated a file identical to the hand-written
        blocks.
  - [x] `/settimana` command (since 2027-01-01 its text is in `~/life`, the code side in
        `docs/LIFE_COMMANDS.md`) and
        the committed `scripts/life-link.ts`, which validates with the real
        `parseWeekJson` and prints the import link. `~/life` itself never leaves the Mac.
  - [x] Phase 2, done 2026-09-28: `Life.tsx` + `LifeImport.tsx`, driven
        end-to-end in headless Chromium with fake data (21 assertions, no
        console errors, 375px without horizontal scroll). The orchestrator
        reordered the Things send so tasks are marked sent *before*
        navigating: iOS may suspend the PWA the moment Things opens.
  - [x] Logged tracker entries editable, done 2026-09-28 (owner-reported):
        a "N logged · edit" list per tracker to fix energy or delete with
        undo. Browser-verified (10 checks).
  - [x] **Plan editor, "By hand"** — done 2026-09-28: `LifeEditor.tsx` at
        `/life/edit?week=…`, plus `PlanPreview.tsx` shared with the import.
        Browser-verified with 18 checks: a renamed tracker keeps its +1s,
        and "Copy last week" keeps the ids. Original spec: [sonnet] a form that
        builds the same `LifePlan` as the JSON import and saves through
        `validatePlan` → diff preview → `importWeek`. It covers focus
        (≤3), rules, trackers (emoji/label/target|max/energy), Sunday
        questions (label/type), check-ins and tasks (title,
        when/deadline, free-text area/project). Ids are generated on add
        and kept on rename, never shown. It is reachable three ways: an
        "Edit week" button (prefilled), a "By hand" option next to
        "Paste JSON", and "Copy last week" for a new week (trackers, rules
        and questions keep their ids). UI only: no schema or sync change.
  - [x] **Things status back into `/settimana`**, done 2026-09-28:
        `scripts/life-things-status.ts` reads a Life export from stdin and
        asks Things, read-only via AppleScript, for to-dos created around
        each send. How matching works:
        - Every send is timestamped in `value.sends` of the sent entry
          (last 10, no schema change). "Resend selected" now records its
          time too, before navigating.
        - Things never changes a to-do's creation time, so a batch is found
          even after renames. Within a batch: exact title first; a single
          leftover pairs for certain; more leftovers pair by shared words
          only when the best candidate is unique. Anything else is
          reported, never guessed.
        - Things gotchas found on first real use (2026-09-28):
          - The app-level `to dos` **excludes the Logbook**, so completed
            items were "NOT FOUND". The Logbook is now its own pass,
            filtered by completion date with a window of at least 14 days.
          - `repeat with t in (… whose …)` re-runs the query on every
            step, which took 2m16s. Five bulk property gets per list take
            8s.
          - The title fallback only considers to-dos created from the
            week's Monday on.
        - [ ] **Canceled to-dos unverified** [opus, XS]: the Logbook pass
              filters on `completion date`. If Things stores cancellations
              in a separate `cancellation date`, canceled to-dos show as
              NOT FOUND instead of canceled. Check with a real canceled
              to-do and extend the filter if needed. Parked by the owner
              until the next week's run.
        - AppleScript gotchas: `st` is a reserved word, and Things terms
          inside a handler need their own `tell` block. Dates are read as
          "seconds ago", because date↔epoch conversion is
          locale-fragile.

        Verified against real Things with fake to-dos: exact match, a
        single rename, two renames in one batch, NOT FOUND, not sent.
        The "completed" path is untested, because it would need ticking a
        real to-do.
  - [x] **Life layout pass** (owner-requested 2026-09-28):
        - [x] Done 2026-09-28, verified on PGlite and with a throwaway
              script. Check-ins without an id get a deterministic one,
              `c-<date>-<label slug>`, derived when read; `setCheckin`;
              `canReturnFromThings()`/`isIosLike()`/`lifeReturnUrl()`.
              *Migration applied by the owner 2026-09-28*, before the
              UI shipped: until then the server would reject check-in
              entries and the engine would dead-letter them.
              `migration list` shows it local and remote.
              Original spec: [opus] Actionable check-ins, data side: new entry kind
              `checkin`, mark done + optional note, plus migration
              `20260928150000_life_checkins.sql`; check-ins get stable ids;
              the export includes them. Also `buildThingsUrl` gets an
              optional `x-success` return URL, used on the Mac only (iOS
              can't route a link into an installed PWA).
        - [x] Done 2026-09-28, browser-verified with 35 checks plus an
              iPhone emulation for the hint and the missing x-success.
              Collapsible state is in guarded localStorage
              `dashboard:life-sections`. Original spec: [sonnet] UI:
              collapsible sections (state kept per device);
              one-line explanations for Sunday check and Export; a
              check-in list with done/note and overdue highlight; sent
              tasks tappable (`things:///search`); a "Sent N at HH:MM"
              confirmation; the iOS "◀ Dashboard" hint.
  - [x] **Life simplification pass**, done 2026-09-29 (owner-requested).
        Browser-verified in headless Chromium at 375px with a faked clock.
        - Trackers are shown as **Habits**: one tap toggles "done today".
          The day strip, energy and per-entry edit sit behind a ▸, and
          energy is no longer prompted on log. Past days of the week can be
          toggled from the strip. On Monday a dashed cell marks last
          Sunday, written to last week's entries (tracker matched by id,
          else by label). UI only, same entries.
        - Check-ins use the same row as Focus/Habits: the whole row toggles
          done, the note is behind ✎, and overdue only tints the date.
        - Sunday check is compact: a "This week" recap (focus, check-ins,
          Things sent, habit counts), the answers on one line, and the form
          behind Answer/Edit answers.
        - A Sunday question can link to a tracker (`tracker`,
          number/boolean only) and is then answered from the log (count /
          target reached), never typed. The editor has an "Auto from…"
          picker. The export marks these "(from tracker)".
        - Tasks can carry `listId`, the Things area/project id, which
          `scripts/life-things-lists.ts` resolves on the Mac (read-only,
          loose name match like `~/life/_sync/things-add.sh`). Send uses
          `list-id`, so it survives renames. Checked against real Things
          read-only.
        - Plan fields only, no migration: the server doesn't validate the
          plan's inner shape.
        - [ ] **Owner:** on the next send, confirm `list-id` lands to-dos
              in the right area (untested; it would create real to-dos).
  - [ ] **Owner, on the iPhone:** tap "Send to Things" from the installed
        PWA and confirm Things opens with the to-dos. That's the last
        unverified piece.
  - Original phase 2 spec [sonnet] — UI on the phase-1 API:
        - registry entry (`ownerOnly`, 🧭; ownerOnly already keeps it off
          `/sharing`);
        - `/life` and `/life/import` routes;
        - Week screen, Import with preview/diff, Things button with
          "Resend selected", Export (clipboard + share), History, SyncCard.

        Then test the Things link from the installed iOS PWA.

## Project 12 — events 📍 (Trentino event collector)

Added 2026-09-28. Public events from many sources in one list, tagged by
interest. The site is static, so crawling can't run in the browser (CORS):
a **GitHub Actions** job crawls daily and publishes `events.json` with the
site. Events are public data, so they can live in the public build. The
owner's saved/hidden events and favourite tags stay on the device (owner-only
sync can come later).

- [ ] **Coverage plan: rings around the owner** [orchestrator, decided
      2026-09-29] — not "all of Italy" (no national source exists, and
      the upkeep isn't worth it). The owner leaves from Trento or Rovereto, by train or car.
      Three rings:
      - **Full** (about an hour; every category): Trento, Rovereto, Riva/Arco,
        Bolzano, Verona (all already covered), plus Lake Garda Veneto
        (Malcesine, Bardolino, Lazise), Merano, Bressanone.
      - **Interests only** (1–1.5 h; creative, theatre, boardgames, festivals, nerd):
        Vicenza, Brescia, Bassano del Grappa, Mantova, Padova.
      - **Spot** (big, specific events only; a hand-curated list is fine):
        Bologna, Torino, Milano, Modena (Play), Lucca (Comics & Games).
      **Progress 2026-09-29 (session stopped at the limit; resume here):**
      - Step 3 DONE: `scripts/events/spot.json` + `adapters/spot.ts`. It has 8
        hand-verified entries: Lucca C&G, Artissima, Portici di Carta, Combo
        (Milano, first board-game fest), SPIEL Essen, Arte Fiera, Fa' la cosa
        giusta, and Play (moved to **Bologna**, 23–25 Apr 2027). Milan Games Week and Miart
        were left out because their sites bot-block us, so their dates are unverified.
      - Step 1 DONE: census notes per town in **`docs/EVENTS_CENSUS.md`**
        (endpoints, robots lines, counts, verdicts). Only the optional
        board-game/nerd associations check was not done.
      - Step 2 PARTLY DONE: `area` + `ring` on every event
        (`scripts/events/areas.ts`), ring-2 interest filter in the pipeline,
        and the Area section in FilterSheet with a Spot badge. Sources added and verified:
        bolzano widened to Merano and Bressanone (ODH, 650 events), `gardaveneto` (71),
        `padova` Comune JSON:API (near, 103), `tcvi` Teatro Comunale Vicenza
        (near, 84).
      - [x] Ring-2 sources, done 2026-09-30 [opus], not yet committed.
        Municipium factory registered and verified; new adapters `ctb.ts`,
        `teatrogrande.ts`, `arteven.ts`, `stabileveneto.ts`, `teatrosociale.ts`.
        Full crawl: 26 sources all ok, 2,187 events after dedup, 125 requests,
        213 s. Published (after 180-day window + ring-2 interest filter):
        mantova 19 (of 57), brescia 14 (of 19), teatrosociale-mantova 15,
        ctb 29, teatrogrande 29, arteven 81 (21 merged with tcvi),
        stabileveneto 33 (Padova). Crawler gained `ctx.postJson`, one retry on
        dropped connections, shared `titleCase`. Area filter checked at 390px
        (Veneto 270, Lombardia 106, Spot badge intact). Details in
        docs/EVENTS.md and docs/EVENTS_CENSUS.md.
        Unverified: Stabile del Veneto images, Teatro Grande kids rule on live
        data; some family shows may slip past the keyword kids tag.
        Follow-ups [sonnet]: per-night dates for CTB/Stabile from detail pages;
        Garda/Peschiera as Municipium config lines only if garda-veneto
        misses things; Operaestate in spot.json next summer. Deferred:
        Comune di Vicenza OpenCity (21 MB per 30 days).
      - [x] **Rovereto: Zandonai + Filarmonica** [opus], done 2026-09-30, not
        committed. `zandonai` was never misconfigured: the theatre's own site
        lists 1 show too. Last season's whole prose/dance programme went up in
        one batch on 2025-10-07, so it arrives by itself in early/mid October.
        Improved: venue set, caps title-cased, "ANNULLATO" dropped, kids tag
        for "Festival dei piccoli". New source `filarmonica-rovereto`
        (`adapters/filarmonica.ts`: RSS + WP REST + per-event iCal, max 40 iCal
        + 8 venue pages per run; 5 events now). New dedup passes in
        `pipeline.ts`: natural-case title wins, and subtitled copies merge
        (same start + town, one title starts with the other). Full crawl:
        27 sources ok, 2,201 events, 133 requests, 225 s.
        Unverified: the fill-in path on a real season's volume; a Filarmonica
        concert at the Zandonai merging with the `zandonai` record; the iCal
        4 h end-time guess.
      - [ ] **Watch after ~10 Oct 2026** [orchestrator]: the Zandonai season
        (~40 shows) and the Filarmonica season arrive, and
        `filarmonica-rovereto` stays under its 60-request cap.
      - [x] Tag follow-ups DONE 2026-12-02 (fantasy→nerd on title only for concerts/theatre, opera → theatre; ci/vi/ne,
        Apprendista, Halloween al Castello confirmed by tests) [sonnet, XS]: `fantasy` in `nerd` fires on music
        (limit to title/summary); Zandonai opera ("Progetto Opera") lands in
        `concerts`; `titleCase` should keep "ci/vi/ne" lowercase; check
        "Apprendista Musicista" target age for the kids tag.
      Next steps, in order:
      1. [opus, research only, no code] Source census for the new ring-1 and
         ring-2 towns: do they have an allowed structured calendar? Check
         OpenPA/OpenCity (`/opendata/api/calendar` allowed?), iCal, WP
         events plugins, regional open data (Veneto, Lombardia, Alto Adige
         ODH already in use for Bolzano: widen its filter to Merano and
         Bressanone?). Output: a table town → source → verdict.
      2. [opus] `ring` field on events (or a region/area field), the page's "Area"
         filter replacing the long city list, ring-2 sources filtered to
         interest categories at crawl time.
      3. [sonnet] Spot events: `scripts/events/spot.json`, hand-curated
         (title, dates, city, url, tags), merged by the crawler.
      4. Parked: first-visit onboarding / personas, `sources.json` +
         "test this source" tool, national topic calendars (running,
         conventions). Revisit only if the owner shares the page more widely.
- [x] Crawler follow-ups DONE 2027-01-01: bare/wrapped title duplicates merged (`mergeNamed`, 19 fewer on the
      day's file), fun-run keywords; images and Verona's size already covered. To watch: volkan's first real event
      (feed moved to eventi.volkantdg.it/calendario.ics); a visitrovereto source if it ever exposes a feed.
- [ ] **Events: Cinema tab** (owner, 2026-10-20). Phase 1 [x] DONE 2026-10-20
      (`screenings.ts` + `Cinema.tsx`, own page `/events/shows` ("Spettacoli": cinema + theatre + concerts, kind chips; theatre and concerts also stay in Events) with an Events | Spettacoli nav (`EventsNav`), `showList.ts`, the same `EventCard` as the list (Save, Go, Hide, Like, Nope, Things, Calendar, Share; `useEventActions`), a film is one card on its first screening of the day (card UI to be refined with the owner): the 100 hall
      screenings of supercinema / trentinospettacoli / cultura-trentino /
      pergine leave the event list and show by day, one card per film with
      town + times, town filter; festivals, talks, cineforums, Mart and
      library evenings stay events; unverified on a phone). Phase 2 [x] DONE 2026-10-20 (`scripts/events/adapters/mymovies.ts`: Trento
      Modena / Vittoria / HarpoLab, Cles, Pergine, Tesero, 16 screenings on the first run; Rovereto stays
      `supercinema`; MyMovies publishes only TODAY, no day parameter, so Trento
      shows just the crawl day: look for the halls' own sites for a full week
      (Cineworld Trento, Nuovo Astra); unverified on a phone). Small leftover: a day-only
      duplicate (e.g. "Taddeo", Tione) stays an event. → DONE 2026-12-02 (one-day all-day hall records are screenings).
- [~] **Recurring activities and courses** (owner brief, 2026-10-14). DONE: (1) `rovereto`
      (eventi.comune.rovereto.tn.it) removed: its robots.txt is `Disallow: /` for everyone; Verona in
      15-day chunks (`chunkDays`), under the 5 MB cap; visitrovereto.it re-checked and still skipped
      (dates in prose). (2) `scripts/events/series.ts`: `recurring` tag + `series` field
      (id, cadence weekly/biweekly/monthly, weekday, count, next dates) on 3+ dates of one
      title+city; never for cinema/theatre/concerts. (4) category `courses`, tag `cycle` (+ `meetings`),
      view "Si ripete" in /events (one card per `series.id`, next start first; visits, tastings,
      markets, exhibitions and performances left out). Cleanup with the owner's OK: Verona 30 days and
      Bolzano/Merano/Bressanone keep only boardgames/nerd/creative/courses (`ringInterests`),
      exhibitions off by default. Signals read 2026-10-14: 5 👍, 12 👎, 5 saved, 91 hidden (too few
      for "Ordina per te"). Open: [sonnet/opus] **`recurring.json`**, hand-curated weekly
      timetables expanded to dated events (the Trento/Rovereto clubs, climbing gyms, CAI SAT sezioni
      publish a timetable, not a calendar; needs the owner's list of places); per-source HTML
      adapters (Università popolare, UPT, Caritro, Centri giovani, Muse/Mart adult workshops,
      Block3/Pietra/Salewa Cube) only for places the owner names: probed 2026-10-14, sat.tn.it,
      roveretogiovani.it and fondazionecaritro.it expose WP news feeds without dates, block3.it has a
      feed to inspect; Infinity and Santa Chiara are behind a captcha on the runner. Crawl in CI is
      about 11 minutes (was 4): watch it after the Verona cut. The owner's fixed-timetable places
      are not scraped from Instagram/Facebook (ToS).
- [ ] Later: more categories, one at a time (SAT/hikes, climbing,
      art/ceramics, the owner's Sunday sources: ViviRovereto, Visit
      Rovereto, Roveretogiovani).
      SAT: source `sat` added 2027-01-01 (all sections; 2 events, no outings yet: look again in spring). SAT Rovereto
      and SAT Trento 2027 are PDF only: by hand in spot.json if the owner wants them. Climbing: no readable source found.

## Full audit, round 2 (2026-10-08: events crawler + CI, Life, config/deps)

Opus audited the crawler/CI and Life, Haiku the config and dependencies. Not
yet fixed; ranked. One Opus finding was **rejected as a false positive**: Life
sync already ignores stale updates (`ignore_stale_update` triggers on
`life_weeks`/`life_entries`, migration `20260930160000_sync_hardening.sql:73-78`).

### Dependencies / config

- [~] **D2 Hosted Supabase settings** [orchestrator/owner] — verified 2026-10-08 (read-only, no secrets
      printed): all 21 migrations applied remotely; every public table has RLS; no write
      policy without WITH CHECK; no SECURITY DEFINER function without a pinned search_path;
      the realtime publication excludes `shop_area_tokens`, `project_invites`, `allowed_emails`;
      as the anon key: every data table answers `[]`/401, `get_invite(random)` = null,
      owner RPCs (`revoke_area_guest`, `rotate_area_token`, `area_share_token`) = permission
      denied; `shop_areas` has no token column; trigger `before_user_created` active; 1 owner +
      1 guest, both with an account (0 whitelisted emails without one). Public auth settings:
      email provider only, signups open (gated by the whitelist trigger).
      STILL UNVERIFIED (needs the dashboard, or the owner's OK to read the CLI token from the
      macOS keychain): OTP expiry (local config says 3600 s, 600 s is tighter), email rate
      limit, MFA on the owner account, redirect URLs.
- [ ] **S1 Turn on "Confirm email" in the hosted Supabase Auth** [owner, dashboard, 1 click] — the public
      auth settings report `mailer_autoconfirm = true`, so an email/password sign-up is confirmed
      instantly and returns a session. With open signups gated only by the whitelist trigger, someone
      who knows an invitee's email could sign up with a password before the invitee's first OTP login
      and get that account (no hijack window is open today: every whitelisted email already has an
      account). Fix: Authentication > Sign In / Providers > Email > Confirm email ON. The OTP-code login
      keeps working. Do NOT use `config push` (project rule). Optional second layer: disable signups
      once the people you want have accounts; re-enable only while inviting.
      2026-12-08: still `mailer_autoconfirm = true` on the hosted project; owner chose to do it
      **before inviting the next guest** (not urgent while every whitelisted email has an account).

## Phone-first week and home (owner, 2026-11-05)

Context: the owner travels to Milan 9-13 Nov with no Mac. Needs: add focus lines from the phone,
run a week without `/settimana`, rearrange the home, study offline.

- [ ] Home follow-ups [owner to decide]: ~~sync stars~~ DONE (project_prefs); sync the card ORDER
      across iPhone/iPad/Mac (still per device in localStorage; project_prefs could carry it); move a card to another section (the area is a registry
      field today, would need a per-device override).
- [ ] Weekly recap [owner]: the recap for week 2-8 Nov is skipped; plan is a **double recap** when
      back (export weeks 2-8 and 9-15 from History, run `/settimana` over both). The week of 9 Nov
      has no plan until then (the quick week covers it).

## Soldi 💶 (owner, 2026-11-24)

A read-only money page fed from `~/life/money/data/monthly-totals.csv` (written by
`~/life/_sync/money-totals.py` at every GreenBooks sync: month, category, kind
income|spend|oneoff|pass, signed amount, budget). The CSV is the source of truth;
Supabase `money_totals` is a mirror. **No real figures in this repo** (tests and dev
demo use invented numbers only).

- MO21–MO25 Soldi from the transactions (owner 2026-12-13, planned together; one at a time, in this
  order; each opens with option-picker questions, then a brief). Data seen 2026-12-13: titles are
  typed by hand and fairly clean (~1.3k distinct after lowercasing), 76 spend titles in >= 6 months
  (streaming, phone, rent, fuel…), notes on ~12% of rows, 12 accounts but two hold most rows.
  No real figures, titles or payees in the repo: demo rows only.
- [ ] MO33 Owner test of MO23–MO31 on iPhone/iPad [owner] (Things "Soldi: prova MO23–MO31 [tu]";
      owner asked to build them all first and test together). Beneficiari; Cerca; Anno: cosa è
      cambiato + calendario + month chips; Mese: A fine mese, Spese insolite (dismiss on one device →
      gone on the other: first use of money_unusual_dismissals), Budget from a row and a chip;
      category page: transactions per year, budget changes, Ricorrenti link; Ricorrenti: old fold,
      Mostra tutti; ?mese= survives a reload.

## Cucina 🍳 (owner, 2026-12-13)

A new project **Cucina** (area `casa`, path `/cucina`, `public: true`: static data, no login, friends
can open it by link). Later it can host the meal planner, recipe box and pantry from the Ideas
section. Local-only, no tables, no sync, fully offline.

**Glossario degli alimenti** (owner, 2026-12-15): a food glossary in Cucina. Owner choices
(two rounds of questions): every category (frutta, verdura, legumi, cereali e farine, carne, pesce,
uova e latticini, formaggi, erbe e spezie, dispensa); used at the supermarket, while cooking, when
putting the shopping away and to decide what to eat, so the entry has **four tabs at the top**
(Spesa / Cucina / Conserva / Idee, one short screen each on the phone). Own page
`/cucina/glossario` (Cucina links to it; room for recipes/pantry later). Varieties and cuts live
inside the entry (Mela: Golden, Renetta, Fuji… and what each is for; Manzo: cuts and how to cook
them), not as separate entries. Emoji per entry, no photos. Price as a band (€ / €€ / €€€ within
its category), no €/kg. Allergens only as labels + a "senza…" filter (no saved profile).
Substitutes ("non ho X? usa Y", with proportions). Linked only with the season views (both ways);
no shopping list / meal diary links for now. Favourites and personal notes: owner only, synced.
Static typed data, public page, fully offline and signed out; only CU7 adds a table. One task at
a time; leftover questions asked when the task is reached.

**Offline first** (owner, 2026-12-15, applies to CU3–CU12): every glossary and Tecniche page works
with no network and signed out, from the first open after install. Rules: data and lessons are TS
modules in the bundle (a lazy chunk is fine: the workbox precache takes every `*.js`; keep each
chunk under its 5 MB `maximumFileSizeToCacheInBytes`, split per category if it grows); no fetch at
runtime, no remote images, fonts or embeds; pictures are emoji or inline SVG; search and filters
run in memory. Each task's e2e opens the page, goes `context.setOffline(true)` and still searches,
opens an entry/lesson and its links (pattern: `e2e/places.spec.ts`). CU7: Dexie first, writes go
through the outbox and sync when back online, like every engine.

- CU6 moved: see "Tecniche" below (replaces the earlier
      "cooking terms" glossary: the words now live in the lessons).
- [ ] CU13 Check the numbers [owner + sonnet, S]: nutrition values and the less sure content were
      written from memory (sources lines say "da memoria"/"stima"). Check a sample against the CREA
      tables online and fix; owner reads a few entries and lessons for wording.
      Wrong for sure: `fave-secche`, whose nutrients add up to 105 g in 100; to look at: `cozze`, 66 kcal against ~80 from its nutrients (found 2027-01-01).
      Numbers DONE 2027-01-02 for 80 foods: all five values are now CREA's, and the source line names the CREA entry (`fave-secche`: fibre
      25 → 7 g; `cozze`: 66 → 84 kcal). Left: the other foods (163), and the owner's read of some entries and lessons.

**Tecniche** (owner, 2026-12-15): some theory on cuts and basic techniques. Owner choices: knife
cuts, meat cuts, cleaning fish; cooking methods, bases and stocks, doughs, the "why" (science).
Form: lesson sheets in Cucina, page `/cucina/tecniche` next to the glossary (not a Learning
course). Lesson (`src/projects/cucina/techniques.ts`, typed): id, title, group, what it is, why
it works, steps, typical mistakes, a simple inline SVG drawing where it helps (no photos), related
foods (link to glossary entries) and related lessons. A word index (brunoise, sbianchire,
mantecare…) points each term to its lesson; glossary entries link the lessons they use. Sources
in the header. Same rules: static, public, offline.

## Esercizi 🤸 (owner, 2026-12-27)

An exercise library: drawings, steps, muscles hit. Owner choices (2026-12-27):

- **Read-only for now**: search and filters, no workout plans, no diary, no weights. No Dexie table, no sync.
- **Equipment: bodyweight, elastic bands and, from 2026-12-30, kettlebells (ES12).** Nothing else: no pull-up bar, hangboard, dumbbells. An
  exercise that needs more does not go in; a wall, a chair, the floor or a door as band anchor are fine, and are named.
  Bands: Decathlon's basic loop bands (owner, 2026-12-27; long or short loop: the owner will check, ask before drawing the band exercises).
- **Three groups**: forza, mobilità e stretching, arrampicata (antagonists, shoulders, core, finger extensors with the band).
- **Drawings: simple figures in code** (SVG, one style, 2-3 positions per exercise), light and dark, offline.
- **Muscles: a coloured body outline**, front and back: full colour = primary, light = secondary; tapping a muscle lists its
  exercises. Names as text too, never colour alone.

Pattern to copy: Cucina's static content (`src/projects/cucina/foods.ts` + `foods/*.ts`, `Glossario.tsx`, `GlossarioEntry.tsx`,
`figures.tsx`, tests on the data). Area `sport`, route `/esercizi`. Texts in Italian.

- [x] ES9 **Validation** (owner, 2026-12-28) [M] DONE 2026-12-31 (closed by the owner): every exercise checked against reliable sources (technique, muscles, doses, when to
      stop) and tried at home. The texts came from general knowledge.
      SOURCES DONE 2026-12-31: `sources.ts` (`ITALIAN` + `ENGLISH` = what each exercise was compared with, shown under "Fonti"; a
      test wants at least one for each of the 122). Italian first when it describes the same movement (owner): Tuscan health
      service, AUSL Valle d'Aosta, Swiss sport office, Physitrack (translated); English after, marked. Hospitals and sport bodies
      first; for a few climbing moves only fitness sites or physios' libraries exist (L-sit, orso, tirata con i gomiti, face pull),
      and some sources show a variant (the label says so). "Vale sempre" on every page: warm-up, how often, stretching dose, bands,
      pregnancy. Fixed: which way the door must open (10 exercises), same cautions for the same risk (osteoporosis, hip
      replacement, glaucoma, holding the breath), claims without support (posture, "protects the elbow").
      Kettlebell start weights are ABOVE ACE's (4-7 kg women, 7-11 kg men): kept (ES14), said on the page; owner to decide.
      NOT DONE when closed: muscles and doses of the last 45 (only the steps were compared), climbing-specific sources; bands long / short once measured, and whether a knot weakens them; trying them at home; a human expert.
      mobilesport.ch blocks an address that asks too often: one request at a time.
- [ ] ES17 **Finish the check of the sources** (owner, 2026-12-31) [M]: what ES9 left out. (1) DONE 2027-01-01: muscles and doses of the last 45 against their sources. Fixed:
      pike (chest helps too), alzate-gambe (hip flexors are secondary), hollow-body and orso (start from 10 seconds). Many of these
      sources name no dose or no muscle: there the text stays general knowledge. Variant in the source: filo-ago is
      2 x 10 moving, ours is held. For (3): the QVH hospital leaflet ties the band to the handle of a closed door.
      (2) DONE 2027-01-02 for 9 exercises (Gripped, Nicros, The Climbing Doctor, Climb Fit; text on the antagonists from La Crux); the other climbing
      exercises have no source for climbers yet. (3) Bands: the owner measures the long and the short
      loop, then the texts for each; does the door knot hold, and does it weaken the band (no source found yet).
- Own workout plans and the diary: ES16.

## Life, Habits, Events: enhancements (owner, 2026-12-02)

- [x] Life: **month, quarter and year in numbers** (owner, 2027-01-01) DONE 2027-01-01 (not yet tried on real devices): `/life/periodi`
      (`src/projects/life/periods/`), from the ⋯ menu of Life and of the Timeline. Focus, habits, Oggi and mood against the period before, by
      week or by month, areas, weeks held per habit. Same readers as the Timeline and the month review. Owner: **numbers only**,
      the plans' texts stay on the Mac.
- [x] Habits: from 2027-01-01 the meal diary counts breakfast, lunch and dinner once each, never snacks (owner). The days before keep their marks.

Owner's answers (2026-12-02): do all three pages, one task at a time; questions
for a task are asked when it is reached, interactively. Order: Habits levels
first (the export and the board depend on it), then Life, then Events.

Run order (owner, 2026-12-02, "go on until the roadmap is done"): HB5b → HB5c → EA1b → HB5d → LF1 →
LF2 → EV1-EV3 → audit leftovers → events backlog → Strumenti/icons. Skipped in this run: Ideas / later
and Learning content (L16-L22, R4-R7). Owner tasks stay with the owner.

**Habits**
- [x] HB5 Smarter habits DONE 2026-12-08 for a–c; HB5d moved to its own Things to-do under Idee / dopo (owner, 2026-12-08) (owner, 2026-12-02: all four below, one at a time, each one's questions asked
  when reached). Builds on the rule-based tips (`habitSuggestions.ts`) and Scadenze; no AI, pure rules.
  - [x] HB5a Levels tune themselves DONE 2026-12-02 (`tuneLevels` in `habitSuggestions.ts`, Over amounts from
    `useHabitDays`; no amounts → +25% step; multi-tap raises perDay only; one lever at a time; also fixed
    one-tap apply wiping Minimo/Pieno) [sonnet, S; reference: `habitSuggestions.ts`]: from the 🌱 ✅ ⚡ split
    (`habitProgressSplit.ts`), often ⚡ Over → propose raising Pieno (to the usual Over amount); mostly
    🌱 → propose lowering Pieno or shrinking the habit. One-tap apply as a suggestion patch. Unit tests.
    Owner 2026-12-02: raise when ⚡ ≥ 50% of the done days in 30 (min 8 done days), new Pieno = the usual
    Over amount; lower when 🌱 ≥ 60% of the done days (min 8), new Pieno = halfway Minimo↔Pieno; weekly
    habits too, in days: 3 of the last 4 weeks above target → +1 day, 3 of 4 held only at the Minimo →
    target = the days actually done.
  - [x] HB5b Today, at-risk first DONE 2026-12-02 (`habitUrgency.ts`, sorted in `HabitTodayTiles`, ⚠ line on
    `HabitTile`) [sonnet, S; reference: `HabitTodayTiles`]: Habits page and Life → Oggi
    order today's tiles by urgency (week target that needs today, streak ending tonight) with a short
    reason line. Pure ranking function + unit tests.
    Owner 2026-12-02: order at-risk → other open → done/rest/skipped today (bottom). At-risk = week target
    needs today (days left = days still needed), streak ≥ 3 ends tonight, 2-day rule (missed yesterday).
    Don't-habits are not flagged.
  - [x] HB5c Patterns & insights DONE 2026-12-02 (`habitPatterns.ts`, folded `HabitPatternCard` on the habit page;
    together ≥20 pts over 60 days, weekdays over 84 days, trend first vs second half of 8 weeks, reasons ≥3; e2e) [sonnet, S-M]: a small card per habit: weak weekdays, habits that tend to
    go together, common Saltato reasons. Pure, from local checks; thresholds so it stays quiet on thin data.
    Owner 2026-12-02: all four (habits that go together, best/worst weekday bars, 8-week trend + level mix,
    reasons breakdown 60 days) in a folded "Pattern" card on the habit page, shown only with enough data.
  - [ ] HB5d Auto-check from data [opus, M] — PARKED (owner 2026-12-02: "interesting question, let it be for now").
    Open questions for when it comes back: which sources (Life health climbs/runs from `healthWeeks`, weekly
    totals → weekly habits; Oggi focus done; Learning practice; events marked going), and whether a manual
    level overrides the data (hand wins) or the data decides (read-only tile like money/app limits). Original: more habits tick themselves from data already in the dashboard
    (like money / app limits / meal diary): which sources first is asked when reached (Life health numbers
    depend on EA1b).

**Life**

**Events** (builds on the existing chips, 👍/👎 and "Ordina per te")

## Offline: collecting data with no connection (owner, 2026-12-10)

Why: the new house has no connectivity. Each device's app already works offline on Dexie, but
devices stop syncing with each other, and Claude Code (so `/oggi`, `/settimana`, `/month`,
`/quarter`, `/year`, `/meal-reconcile`) needs the internet. Goal: capture everything offline,
move it between devices without the internet (AirDrop), analyse later when online. Owner wants
**as much as possible to work offline**. Agreed habits until then: log on the iPhone only;
Oggi lines added by hand in the app (`AddLine` in `DayFocusSection`) with `🎯` set in Things on the phone;
week exports AirDropped to the Mac into `~/life/_sync/inbox/offline/` (private, never uploaded).
Order: OF5's runbook first (docs only); then OF4, OF11, OF7, OF6; the views OF9, OF10, OF8 after. (OF1–OF3 done or already there, 2026-12-10.)

- [ ] **OF5 Offline runbook + airplane-mode pass** Runbook DONE 2026-12-10 (`docs/OFFLINE.md`, linked from ARCHITECTURE "Which doc for which job"; its last section is the owner's checklist). Open: the owner's airplane-mode pass. Original brief: [sonnet docs, XS; then owner] — `docs/OFFLINE.md`
      (no personal content): what works offline per piece (app per device ✅, sync between devices ❌,
      Claude Code ❌, Things local ✅ / cross-device ❌, Calendar and GreenBooks stale), the rules (one
      logging device, AirDrop exports to `~/life/_sync/inbox/offline/`, Oggi by hand), the
      back-online order (as in OF4), and a phone hotspot for 10 min as the shortcut. Link it from
      `docs/ARCHITECTURE.md`. Then the owner's pass **before the move**: iPhone in airplane mode for
      a day (habits, Oggi line, meal entry, Sunday check-in), export week → AirDrop to the Mac with
      Wi-Fi off; Mac Chrome opens `#/import` from the SW cache offline; back online: the phone's
      outbox flushes and the Mac pulls the day; nothing duplicated (Sync health clean). Also before
      the move: Learning → "Scarica per offline" on iPhone and iPad (E4a), and know that Events and
      Soldi show the last data fetched (stale, not broken).

## UI, project by project (owner, 2026-12-22)

- [ ] UR1 **Rethink the UI of each project** (owner: "ripensare la ui di progetto per progetto, ci sono problemini da
      risolvere") [with the owner, one project at a time]: look at it together on iPhone and Mac, list what is annoying,
      decide, fix, tick it in the Things checklist (Home, Habits, Life, Soldi, Events, Cucina, Meal Diary, Learning,
      Links, Siti, Tarocchi, Strumenti, Zine, Local Transfer, Settings, Sharing). A problem shared by several pages is
      fixed once in `src/components/`, like the ☁️ sync sheet (`SyncCloud.tsx`, 2026-12-22).
      Home (2026-12-23, owner's decision after trying a new one): no Home for the owner, the app opens on **Life**; the
      other projects are in the sidebar (Mac) or behind ☰ (phone, iPad portrait), same list with counts. Guests land on
      their projects as icons. Stars and area order moved to Settings; the last page is still reopened at launch.
      Habits (2026-12-23): short header (+ Nuova, ⋯), tabs Oggi / Settimana / Mese, the other views (Scadenze with its
      count, Board, Categorie) and pages in ⋯; even tiles with one line, always A–Z, no Urgenza sort (`compact` on `HabitsPanel`: Life keeps the full
      layout until its turn); the settings form on `/habits/:id` is closed until asked; all in Italian.
      Soldi (2026-12-23): Cerca and ⋯ (Patrimonio, Ricorrenti, Beneficiari, Importa transazioni) in the header instead of
      five links; Mese and Anno start with the three tiles; in Mese the budget is second-order information (owner):
      Budget, A fine mese, Spese insolite and Gestione are closed rows of one card at the bottom (`FoldRow`), and in
      Anno Budget and Spese più grandi; smaller donut on phones; a group says "N € oltre budget" (the sum of its categories' overruns).
      Owner: **comparisons stay apart from the default, which is the current period.** Mese and Anno show no "vs"; the old
      period views, plus what changed against the year before, are the page Confronta periodi (`/soldi/confronta`, in ⋯).
      Andamento keeps only charts (12 months or the year, messo da parte, calendar); "troppo veloce" is in the Budget row.
      Events (2026-12-23): header with + and ⋯ (Spettacoli, I tuoi interessi, selection, failed sources); two rows of
      controls (search + Filtri; Oggi, Domani, Weekend, Salvati), the rest in Filtri (Mostra, In scadenza, zone,
      distance); compact cards (time only under the day, one badge, 👍 👎 ★; the other actions in the open card);
      on Mac the first event is already open; all in Italian (the seed's technical errors stay in English).
      Cucina (2026-12-23): Stagione, Glossario and Tecniche are three tabs on top of each (`CucinaHeader`); products in
      two columns with "ultimo mese" and "Da <mese>: …" instead of the Inizia / finisce view (the zone is on the food's
      page); glossary categories in one scrolling row, the rest in Filtri; lessons in closed sections per group.
      Cucina again (owner, 2026-12-24, after CU14-CU16: "unire le cose ridondanti"): four sections, **Ricette, Dispensa,
      Alimenti, Tecniche**. Ricette: search + Filtri (diet, season, cuisine), Il Menu a closed row, "+ Nuova" in the header.
      Dispensa: "Cosa ho" and "Cosa ci faccio" (the old "Ho questi ingredienti", with the pantry's foods to tap).
      Alimenti = Glossario + Stagione: "Di stagione" is its first view; Calendario (`/cucina/calendario`) and Confronta in ⋯.
      Food page: tabs right under the description, varieties in Spesa, own recipes in Idee, notes a closed row. `/cucina`
      opens on Ricette for the owner (or whoever has recipes there), on Alimenti for the others; the old links still work.
      Meal Diary (2026-12-23): the text field at full width with the meal above and day / by eye / mood in a small row
      below; entries show text and calories, a tap opens macros, edit and Elimina; days before yesterday closed with
      their total; one Andamento card (chart + counts); all in Italian. Still one line and one tap per meal.
      Learning (2026-12-23): every course on the home by area (the area pages are gone, their links redirect); a course
      page shows progress, Riprendi, closed "Come funziona il corso", and levels as sections with only the current one
      open and modules as rows; module tabs fit on the phone; offline download is a small row at the bottom.
      Links, Local Transfer, Tarocchi, Siti, Strumenti, Settings, Sharing (2026-12-23, three sonnet workers in parallel):
      same style: short header, compact rows in one card, details and Elimina behind a tap, all in Italian. Links: the
      title opens the link, read ones are in a closed "Letti (N)". Sharing: one row per guest, the links in three closed
      rows, no permission logic touched. Shared texts (dialogs, search, help, update toast) are Italian too; closed rows
      are `src/components/Fold.tsx`. Zine: page edges in the
      Mac thumbnails; Carta e fotocopia, Margini and Scorciatoie closed in the side panel.
      Life (2026-12-23): two tabs. Oggi (`week/TodayTab.tsx`, works without a plan): the day's focus, today's habits as
      the Habits page's even tiles, the mini habit under the focus and today's meals as a row (owner, 2026-12-23; Budget moved to Settimana). Settimana (`?vista=settimana`): glance card (engine names inside the bar, the narrow ones under it), focus,
      check-ins and notes open, the rest closed rows; the habits' week recap is one of them. Owner: nothing removed, but
      Studio, Cibo and Budget are one line that opens their project (`week/LinkRow.tsx`). Riordina is in ⋯. Timeline:
      Anno in pixel and Insieme in ⋯; Mese: habits day by day and screen time closed. Editing a week by hand no longer
      drops its engines. e2e `life-tabs.spec.ts`. Every page is done: the owner tries them, then UR1 closes.
      Second look (2027-01-01), measured from the DOM on every main page (390 and 1280 px, light and dark) with the
      demo data. Fixed: grey text without a dark variant (42 files), "← back" links 20 px high (now 40), labels on grey tiles, tinted badges and
      Elimina below 4.5:1, the mood faces past the phone's edge, small links in the habit recap, legend and vacations, cut habit
      names in Periodi. Nothing removed, no new look. Left as they are: the columns of the charts and the
      year's pixels (narrow by nature), and small contrast misses on the ✕ of a link's tag and in the Zine editor (Copertina, ⠿).
      Then the detail pages (a recipe, a food, a lesson, a manual card, the habits, an exercise and a set, a site preview) and
      the inside of two courses, same day. The one real defect: `INPUT`/`SELECT` were `w-full` and beat any narrower width
      next to them, so an app's name in the limits and a question or check-in in the week editor had 30 px to write in;
      fixed once in `components/field.ts`. Not done: VoiceOver, a real iPhone or iPad.

## Revisione a più voci (owner, 2026-12-27)

Why: the owner wants the six-expert debate of the `site-review` skill (Experts mode) for the dashboard and for each of its
projects, plus one more pair with opposite opinions on the future of each. **Planning only: read-only agents, no code.**

Owner's choices (2026-12-27):
- **Six experts**, three opposite pairs: S1 security / S2 pragmatic simplicity; U1 daily use on the phone / U2 accessibility,
  performance, offline (instead of SEO); A1 minimalist / A2 platform and reuse.
- **Future pair**: F1 expand + dreamer / F2 remove + real use. For each project both also say if there is room for
  **sharing**, and how it works **without AI**: the app must be able to collect data and show it with no AI at all; analysis
  can be done another way. New ideas that need AI to be used are rejected.
- **Sized to the project**: all eight on the base and the six big ones; U1, A1 and the future pair on the small ones.

How: two rounds per project (opinion, then each challenges its counterpart), the lead checks every finding in the code, the
owner decides, and only then what is left goes to Things. Brief and reports in `reviews.local/` (ignored by git: the repo is
public and a report may describe an open hole). One project at a time; stop after the pilot to look at result and real cost.

From the pilot, approved by the owner 2026-12-27 (points in each Things checklist, evidence in `reviews.local/1-base/`):

- [ ] RV3 **iPhone annoyances in the shared base** [sonnet] [M]: header and safe area (owner checks on the phone first),
      Riprova / Scarta reachable from the warning, visible outcomes, snackbar under the update toast, contrast, leftover English.
      2027-01-01: the undo snackbar sits above the update toast, wraps to two lines, role=status.
- [x] RV4 **Cleanup of the base** [sonnet] [M] **DONE 2026-12-31**: one Supabase query helper for the scripts, `WORKFLOW.md`, this file lighter, dead Life
      writers and old docs, `ListPage` out (owner, 2026-12-27: replaces the KS5 choice), generator owner-only by default.
      Done: `scripts/supabaseQuery.ts`; `ListPage` and `ListRow` gone, the generator writes a minimal page (`--shared` for
      guests); iPhone apostrophes match in every search. `sync:spesa` / `sync:close` not yet run from a plain terminal.
- [x] RV5 **Usable without AI** [opus for the meal rules, sonnet for the rest] [M] **DONE 2027-01-01** (not yet tried on real devices): written rule in `docs/NEW_PROJECT.md`. Meal Diary
      (owner, 2026-12-27, replaces "numbers from AI only"): copy an identical past entry, marked "≈"; similar entries and one
      portion of a named recipe only as suggestions to tap (see round 5); else blank; `/meal-reconcile` optional. `/oggi` only picks the focus. Oggi: today's saved events
      and expiring food, one line each, only when there are any.
      Done: `meal-diary/mealPast.ts` (only the same words copy by themselves; past lines and "≈ 1 porzione di X" are chips under the
      field); the rule is in `docs/NEW_PROJECT.md`; `/oggi` no longer runs the meal and pantry flows; Oggi shows events saved for
      today (not the long runs) and food expired or within three days. The month's verdict per habit was done in RV9.
- [x] RV7 **Check of the published sites** [orchestrator] [S]: analysis, then the owner decides. **Checked 2026-12-30**, live pages
      of the five sites on the address (amarti, angelo, annina-preview, arianna, letizia-website): **no external script loads**.
      One embedded form (Tally, an iframe of another origin: it cannot read the dashboard's data). **Closed: the sites
      stay where they are** (owner, 2026-12-30). Look again before adding a third-party script to any of them.

From round 2, Habits (owner, 2026-12-27):

- [x] RV8 **Habits: right numbers** [opus] [M-L] **DONE 2026-12-30** (not yet tried on real devices): one `judgeWeek`
      (`habits/habitJudge.ts`) for tile, habit page, recap, calendar, Life and exports. **The new rules count from Monday 4/1/2027**
      (owner; `NEW_RULES_FROM`): older weeks keep the recap's verdict (`judgeDays`, locked by `habitPastWeeks.test.ts`), so the
      habit page's past bars and streaks now say what the exports said. New rules: a day whose data has not come from the Mac is
      'unverified' (in memory only), never a miss; first and last week pro-rated; a running week is in progress, never missed; a week
      of only rest has no verdict; the month is the sum of its weeks by Monday (from 2027; December stays 1-31, so 1-3 January are
      in no month); a rest day leaves the 📵 evidence; an experiment planned ahead starts at its cycle; the days between archive
      and restore are not judged and **the streak restarts from zero** (owner); one habit's vacation no longer proves another (S1-6).
      📵 **stays "at most 4 a day"** (owner): one day past it misses the week; a weekly tolerance counts extensions. The form used to
      turn it weekly at every save. The menu and "fatte oggi" share one count (no "don't", no rest, no ended habits).
      Note, for whoever moves code: `~/life/_sync` (`dash-read.ts`, `habit-weeks.ts`, `week-export.ts`, `month-export.ts`) imports
      from the last commit of `src/projects/{habits,life,events}` and `src/lib`: look at the imports of all four.

From round 4, Soldi (owner, 2026-12-27):

- [x] RV12 **Soldi: right numbers** [opus] [M] (**DONE 2027-01-01**, see the end): one shared "up to this month" cut for every page (owner: scheduled future months are
      hidden), `dataEnd` in `findRecurring.ts` and the budget sheet's default month included; "dati al …", and the forecast and
      per-day figures count from that date; forecast on the median, none in the last days; pace alerts only for categories usually
      paid twice a month or more; a last month deleted in GreenBooks goes here too (`monthLink.ts` `chunk`); `sync.ts` shows the
      Transazioni line and the error texts; a skipped import is offered again (same fix as RV10). Year projection: label only, the
      "closed months only" method was no better on real data. **Before 2027-01-01 the owner checks the 2027 budgets in GreenBooks**
      (none in the 2026-12-27 backup). **February 2027: one source of budgets or two** (owner; dashboard budgets have 0 rows).
      **DONE 2026-12-30** (not yet tried on real devices): every page reads its rows in `useMoneyRows.ts`, the data's day is in
      `dataDate.ts`, Life reads `moneyStatus.ts`, a deleted last month is `goneMonths.ts` (only from a file that is clearly whole,
      else nothing is sent; `--until YYYY-MM` confirms by hand). Forecast rounded to 50 €, none in the last 5 days. A skipped
      import: `sync:open -- --again` (RV10), only the last opened batch. A recurring payment already entered with a later date
      this month no longer counts twice in the forecast (`enteredLater`). 2027-01-01: the owner wrote the 2027
      budgets in GreenBooks. The February choice (one source of budgets or two) has its own to-do in Things.
- [x] RV13 **Soldi: daily use** [sonnet] [M]: "restano N €" for every budgeted category, search by amount and date, back keeps the
      month and place, one import page (the three old routes redirect), plain texts instead of Mac commands, the line that joins
      Messo da parte, loans and Patrimonio, readable Need/Want chart. **Nothing is removed** (owner): savings goal, "Nel tempo" and
      "Tabella" stay. No new views before MO33. No sharing; no Soldi step needs AI to collect or show.
      **First half DONE 2027-01-01** (not yet tried on real devices): the open Budget row lists every category with a budget, left or
      over; the percentages say what they are a share of; Cerca takes amounts and dates and shows the last 20 when empty; tab,
      level and open category are in the URL, so Back from a category finds the month as it was.
      **Second half DONE 2027-01-01** (not yet tried on real devices): one import page (the three old links redirect to /import);
      one sentence says where the data comes from; Patrimonio says messo da parte + loans = change; Entrate says "di cui rimborsi";
      the Need/Want chart is drawn at its real width and read month by month; calendar colours and focus marks; yearly payments to come.
      The month review (Life, `MoneyMonthRow.tsx`) says kept, categories over budget and the change of Patrimonio.
      **DONE 2027-01-01.**

From round 5, Cucina + Meal Diary (owner, 2026-12-27):

- RV5 changed (owner, 2026-12-27): an identical past entry is copied by itself; similar past entries and "≈ 1 porzione di X" are
      **suggestions to tap**, never automatic (replayed on 136 entries, the automatic rule filled 17, the recipe ones often too low).

From round 7, Learning (owner, 2026-12-27; sync works, but the cloud holds 4 quiz answers, 3 positions, 0 cards, 0 reviews):

- [x] RV18 **Learning: a review that works** [opus] [M] **DONE 2026-12-31** (not yet tried on real devices): "Da ripassare" writes a review row due tomorrow (today it writes nothing: first of
      all); due items of courses not downloaded are said, not hidden; answers saved on the tap; graded items before new ones;
      resets ask first; Vocabolario starts with one language; Life's week reads the same learner state (ticks, reviews and
      vocabulary included); a "5 minuti" button that starts from the last course opened; `claimLearningRows` at sign-in even with
      sync off (L25 needs it).
      Done: "Non ancora" = a `learning_reviews` row at step 0 due tomorrow, no migration; `readLearnerStates` (`engine/store.ts`) is
      the one reader and `engine/week.ts` the one week count, for Life too; "5 minuti" = 15 items at most, 10 of them new. A
      different account signing in clears the previous one's Learning rows even if they were never synced. Small, open: at the first
      step "Di nuovo" and "Difficile" both say "domani".
- **Content queue paused** (owner, 2026-12-27): L19-L22 and L24 go on only for the one course the owner is studying, to be named (not
      known yet, so none for now); mistakes met while studying are always fixed. **L25 after two weeks of real Ripasso use**, that is
      after RV18. No new courses, no new sharing code.

Synthesis (2026-12-27, whole text in `reviews.local/10-sintesi/SINTESI.md`):

- [ ] RV22 **Order of the fixes** [orchestrator]:
      **A nothing is lost**: RV10 (first three), RV2, RV20 (first four), RV14 (first three), RV7 check. **B wrong or broken**: RV12, RV16,
      RV18, RV9's removals then RV8, the rest of RV10 and RV14. **C daily on the phone**: RV3, RV15, RV13, RV17, RV19, RV5, RV11.
      **D order in the house**: RV4, RV6 (done), RV21 (done), the rest of RV9 (done) and RV20 (done). Constraints: RV9 removals before RV8; RV14 (first three) before
      RV5; RV8 before the month close of RV11; RV18 before L25; one migration at a time.
- Rules that come back in several projects, to follow in every fix: each project exports **one tested reader** and Life only calls it;
  **missing data is never zero** and Mac-fed numbers say "dati al …"; "sent" is recorded only once imported; a write touches **only the
  changed fields of the stored row**, and nothing when nothing changed; list state and tab live in the URL; undo, or a question when the
  cloud copy goes too; a state is never told by colour alone.

- [x] SH1 **Analysis: sharing projects and / or the dashboard with people** (owner, 2026-12-28) [orchestrator, no code] [M]: who, what
      and why first; then the ways (plain link to a public project, invited guest, a copy of one's own, a project on its own page),
      what a visitor sees today, privacy, cost, upkeep. Ends with a recommendation and the owner's choice. Start from what exists
      (public projects, `project_members`, `learning_course_grants`) and from the review's "no new sharing code for now": the
      analysis may confirm it or change it.
      **Owner's answers (2026-12-30)**: with friends, anyone who has the link, and people who want a dashboard of their own; ideally
      every project, but a project shared alone **must be installable as a PWA and show only itself**; visitors look, or keep data of
      their own (not: write together with the owner).
      **Found**: IC4 already emits a manifest, name and icon per project, but its scope is the whole app and the menu stays; the
      address is a `#` route, so chats cannot show the project's own preview. Signed out, projects save on the device already, but
      `ownerOnly` ones (Life, Soldi, Meal Diary...) are hidden from everyone else. Only `learning_*` and `project_prefs` have rows per user in the cloud.
      **Proposal, waiting for the owner's choice**: (1) solo app: a real page per project, `/dashboard/app/<id>/`, with its own
      manifest, scope, icon and preview, no menu / palette / links to other projects; Esercizi first, with the ES11 warning; then
      Zine, Cucina (foods and techniques), Events. (2) projects with data: solo app, visitor's data only on their device, with a
      backup file; before each one, check that nothing of the owner's is in the public bundle. (3) a dashboard of one's own: the
      same, choosing the projects; cloud sync for others only if someone asks (either rows per user in the owner's Supabase, who then
      keeps other people's data, or their own copy with their own Supabase). RV6 still holds: nobody sees the owner's Habits.
      Owner (2026-12-30): yes to (1), at `/dashboard/app/only/<id>/`, locked on the project, and it must know about updates.
      Owner (2026-12-30): yes to (2) too, one project at a time; a guest's data stays only on their device by default (already so:
      `effectiveSync` in `syncSwitch.ts` is on by default only for the owner). (3) not now: only if someone
      asks. **Closed 2026-12-30**; the work goes on in SH2.
- [ ] SH2 **Solo apps** (owner, 2026-12-30) [opus] [M]: BUILT 2026-12-30 for Esercizi, waiting for the owner's test on the phone
      (install, icon, offline, "C'è una versione nuova"). One entry in `SOLO_IDS` (`src/lib/soloProject.ts`) + `app/only/<id>/index.html`
      + routes in `src/solo/routes.tsx` + icons (`"solo": true` in `scripts/icons/choice.json`). No menu, sign-in or sync; any other
      route goes back to the project. Next: Zine, Cucina (foods and techniques only), Events. Known cost: the offline copy
      downloads the whole dashboard's files (~4.7 MB), not only the project's.
      2027-01-01: links to hand out on /sharing, per project: solo, invite, or the dashboard page where there is no solo app yet,
      each with what the person sees (`projectLinks()` in `src/lib/projectLinks.ts`); Strumenti rows give the same link.
      2027-01-01: solo apps also for Spirit Island, Zine, Events and Cucina (foods and techniques only, `SOLO_PART`); what a project
      leaves out there is behind `SOLO_PAGE`. To try on the phone: install, icon, offline.
      2027-01-01: several solo projects in one link, `app/only/?p=esercizi,zine`, ticked on /sharing (`SoloPicker.tsx`,
      `soloIdsFrom()`): a list of just those, also offline. Public projects only, the address can be edited. Not an installable
      app (no manifest); that Add to Home Screen on iPhone keeps the address is to be tried.
- [ ] SH3 **Sharing, two kinds, per person** (owner, 2027-01-01) [opus] [M], design first. (1) By email: the guest sees the dashboard
      with only the projects granted, chosen finely where a project allows it (Learning courses). (2) Solo: no account, only the
      projects shared, also several in one link. Different for each person and changeable afterwards, from /sharing.
      Today: `project_members` can be changed per person at any time; `project_invites` is one link per project, the same for all;
      a `learning_invites` link's courses cannot be edited; access is copied at join. Missing: a table of links (label, projects,
      courses, revoked), the link id on the member and grant rows, RPCs to create / edit / revoke. A solo link carries no identity,
      so changing one already sent needs a code looked up on the server.
      Guests by email, read in the code 2027-01-01: Home, menu and search list every project that is not `ownerOnly`, granted or not,
      and a typed address opens any page (the data is protected by RLS). To show only the granted ones: read the guest's own
      `project_members` rows (RLS allows it) into a cache like `learningAccess.ts`, and add the public projects to
      `shareable_projects` (small migration). Files: `lib/projects.ts`, `lib/useVisibleProjects.ts`, `lib/projectInvites.ts`,
      `components/Layout.tsx`, Settings, Strumenti, `sharing/shareable.ts`.
      **Decided by the owner 2027-01-02: everyone sees only what they were given.** Signed out: only the projects of the link
      received; public ones still open by address, but no list shows them. Guest by email: Home, menu and search show only the
      granted projects; offline before the first read, a notice asks to connect, never the full list. His condition: `app/only/`
      links stay respected, i.e. locked on their projects with no way from there to the rest.
- [x] TS1 **Fewer tests, and less time spent writing them** (owner, 2026-12-31) [M] **DONE 2027-01-01**. Rule in `WORKFLOW.md` and
      in the builders' briefs (owner: only the essential things that break without them; tests needed while building are
      throwaways in `tests.local/`, gitignored). From 273 files and 3,491 tests to 194 and ~3,070 (-4,500 lines): gone are the ones on
      UI, texts, search, colours, drawing helpers of Zine, habit tips and patterns. Allergens and calories of the foods are now
      one test over all of them. Most of what is left in number are generated cases (Esercizi: ~790 from three files), not
      written ones. Any removed test is in git before this commit.

Not to build for now (both sides of the future pair agreed): new projects, new event sources, new sharing code.

## Ideas / later

- [ ] **UP2 Workmac: capture and sort tasks at work, into Things in the evening** [opus] (owner's Upgrade list,
      2026-12-21; decided with the owner 2026-12-30). The work computer has no Things. Notion is out of scope (it
      opens in the browser).
      Decided: a new owner-only project (`docs/NEW_PROJECT.md`), tied to ONE Things project "💻 Workmac": only what
      sits in it leaves the Mac, nothing else from Things. On the page: add quickly, tick, edit title and date, and
      sort: destination list, date, tags. Both personal and work tasks.
      Proposed, to confirm at the start: a "work / personal" mark with a filter; work titles stay generic (no client
      names or company data, the rows go through Supabase); destinations and tags are a short list of labels sent
      from the Mac (aliases of `~/life/_sync/things-lists.tsv`), never the content of those lists.
      Steps: (1) page + table + sync engine: add, sort, tick, works offline; (2) `sync:workmac` on the Mac: preview,
      yes, then writes to Things (`things-add.sh` / `things-edit.sh`; a sorted task lands in its list and leaves the
      page), run again safely with the Things id kept on the row; (3) Things → page: what is in the project now,
      through the import queue. Changed on both sides → ask, never decide alone. Never closes a repeating template
      (see `sync:close`). Never sends `~/life` content to the cloud.
      Check first: the dashboard opens and the OTP sign-in works from the work computer.

- [ ] **🕸️ People graph: who brings whom, who to invite** [opus] (noted
      2026-11-18, parked: decide at the owner's monthly review, 2026-12-06 or
      later; no code before that). A view, not a new place to type: nodes =
      people, groups by origin (school, places, work, family), edges = "met
      through" + "seen together" counted from the owner's meetings log,
      plus who organised (🙋‍♂️ / 📩) and "not seen for 3+ weeks" in red.
      Purpose: pick who to invite together and spot bridges/isolated people.
      Open question first (owner): what actually brings new people in; the
      "places with a regular slot" reading was rejected. **Personal data:
      owner-only Supabase rows, never in this public repo** (no names in
      code, seeds, tests or docs). Try first as a private page generated from
      the log; build here only if it gets used.

Candidate new subprojects (brainstormed 2026-07-04; regrouped with the owner 2026-11-18 after the
audit, see "Audit 2026-11-18" D1). Dropped ideas are archived in `docs/ROADMAP_ARCHIVE.md`.

**Cheap: a simple list page each** (`docs/NEW_PROJECT.md`):

- [ ] **🎒 Gear tracker** [sonnet] — climbing gear wear/retire dates,
      cross-referencing `climbSessions` counts. Effort M.

**Folded into existing projects:**

- [ ] **🧳 Packing lists → shop-list areas** [sonnet, S]: "duplicate area" and "uncheck all".

**Real projects (own data model):**

- [ ] **💰 Trip expenses: Tricount → GreenBooks** [opus, two checks first] (was "Expenses / shared budget", a mini
      Splitwise; owner, 2026-12-30: he already uses Tricount and keeps it, the problem is typing the same expense
      in several places). No new project in the dashboard. Goal: a trip's expenses are typed only in Tricount, then
      one command brings them all into GreenBooks; Soldi gets them from there as today.
      Known: Tricount removed its CSV export (only unofficial clients read a group by its key); GreenBooks for Mac
      has a CSV import that skips duplicates. Never write into the GreenBooks database (iCloud sync).
      Check before building: (1) a real group can be read (who paid, amounts, shares, dates, currency);
      → OK 2026-12-30, a finished trip read in full, shares add up, foreign currency already converted; the server
      refuses old app versions, so the declared version will need an update now and then;
      (2) a small CSV imports well (categories, transfers, duplicates) and how many clicks it takes.
      **Decided by the owner 2027-01-02: no "Tricount" account** (it was proposed here, now dropped). A group's expenses
      follow the method he already uses: his share goes in the expense's category, the other side in a "<Name> Debiti"
      category of the person, and the file is imported in the account he paid with. Script in `~/life/_sync` (private),
      run again safely: only new or changed expenses.
      Two kinds of group (owner, 2026-12-30), one config line each (key, who the owner is in it, kind): a trip = one
      GreenBooks category; an open account = Tricount categories mapped once to GreenBooks ones, unmapped → ask; a trip
      named in the expense's title wins over the category.
      The config stays in `~/life/_sync` (whoever has a key can read the group), never in this repo.
      Built 2026-12-30: `npm run sync:tricount` (`~/life/_sync/tricount-sync.py`): a tag in each note, only the
      difference with GreenBooks at each run (new, changed, deleted). Still open: the first real import with the
      new method (check 2); dates in the file are month/day/year, to choose in the import window.
      Later, separate: a quick expense field in Soldi → GreenBooks through the same import.
- [ ] **🧠 Heads: a five-minute daily round** [opus for step 1, then sonnet] (Things "App tipo Smartheads"; decided with the owner
      2026-12-30; name to choose). Inspired by smartheads.app (Deepstash, Dilemmo, Paladin, Empirio; not Protocol:
      Habits covers it). ONE new project with four "heads", not four apps, separate from Learning; not the
      single-file `localStorage` app of the original note.
      Decided: heads Ideas, Dilemmas, History, Business; all content in English, written for this app. The owner's
      Readwise highlights are NOT used (they never leave the Mac).
      Proposed, to confirm at the start: a round = 4 cards + 1 dilemma, then it is over (no endless feed). Card =
      headline (max 10 words), 2-3 short paragraphs, "Try this today", source; keep or skip, kept ones come back
      (reuse the scheduling of `learning/engine/review.ts`). Dilemma = scene, 3-4 choices, then trade-offs,
      second-order effects and the mental model for every choice, no "right" answer; choices are saved, so it can be
      taken again months later and compared. History = short stories in time order.
      Content: static in the bundle, lazy per head, works offline, original texts (never copied from those apps),
      every fact and quote with a real, checked source. State (seen, kept, choices) in Dexie + sync, owner-only.
      Steps: (1) project, card and dilemma formats with tests, daily round, 5 cards per head as a sample and the
      owner's opinion on them BEFORE writing more; (2) Ideas, 30; (3) Dilemmas, 15; (4) Business, 30;
      (5) History, 30; one head per task. After a month of use decide whether to write more.
      Step 1 built 2027-01-01, as a trial: `/heads`, owner-only, 5 cards each for Ideas, History and Business and 5
      dilemmas; formats in `src/projects/heads/types.ts` (checked by `round.test.ts`), the round in `round.ts`, every
      source opened on the day in its `checked`. On this device only (Dexie v51): no cloud table, so phone and Mac each
      have their own round, and these rows are not in "remove private data". **Waits for the owner's opinion on the 20
      texts**; then sync (`docs/NEW_PROJECT.md` steps 4-5) before step 2, or the removal.
- **🍲 Meal planner**: CANCELLED (owner, 2026-12-24). The recipe box is done (CU14).
- **🥫 Pantry inventory**: now CU16 in Cucina.
- [ ] **🎲 Board games** (`/giochi`, public since 2027-01-02) [sonnet] (noted 2026-12-08; started by the owner 2027-01-01).
      (1) BUILT 2027-01-01, **waits for the owner's test on the phone**: Spirit Island (`/giochi/spirit-island`, code in
      `src/projects/spirit-island/`): the calculator that was at `/spirit-island` (that address redirects; the solo app is still
      the calculator alone) plus Scala, Spiriti, a page per spirit (box, complexity, link to the fan wiki: no text or picture is copied from it, the art is the publisher's and this repo is public), Partite and Numeri (`insights.ts`: wins against those expected at that difficulty), read from the board games history by `reader.ts`. The history is imported in `/giochi` (owner, 2027-01-01), not in a game: every
      title, kept as logged (`src/projects/giochi/`); only Spirit Island gets a section of its own (owner, 2027-01-02); the common part has Numeri (figures by year, alone or in
      company) and Curiosità (`stats.ts`: wins against chance by person, title, weekday, practice; longer first games; titles
      to dust off); the other titles show a few figures and their plain list, and each section reads
      the games with its own rules (who won a solo game, a second hand or the automa, only the game's reader can tell).
      For Spirit Island the adversary and level come from the play's variant, else from the comment; spirit names typed by hand are matched in `spiritNames.ts`. The owner's solo
      games are all logged at one place, under several player names (owner, 2027-01-01): `soloPlace()` finds it, and every seat
      there is the owner (150 solo games, 49 in company). Dexie
      v53 `boardPlays` (in place of v52 `spiritPlays`): this device only, because it holds other people's names; each import replaces it. BG Stats stays the only
      place where games are logged. (2) To decide with the owner: sync between devices (`docs/NEW_PROJECT.md` steps 4-5), with or
      without the names. The five bars on the back of each board (offense, control,
      fear, defense, utility) are in `spiritNames.ts`, read from the wiki in the owner's Chrome 2027-01-02; a bar is relative to the
      others of the same spirit, never compared between spirits. (3) To decide: the shelf ("what do we play tonight", games never played) from the same export; the
      BoardGameGeek API needs a token since autumn 2025 (suggested player count, weight).
      Owner, 2027-01-02: yes to one list of the games he owns, here, from BG Stats, kept in sync; he also wants to see how much he
      bought and spent; the Kickstarter wishlist stays in Notion, and a game enters the list only when it physically arrives. Details: `~/life/mind/games-project.md`.
      (4) BUILT 2027-01-02, **waits for the owner's test, after a new import**: "I miei giochi" (owned copies, expansions apart, by number of
      players, never played or untouched for longest), "Comprati e spesi" by year (money from Soldi's Gdt category, arrivals from BG Stats'
      collection history; BG Stats prices only on each game's page, never summed), a page per person, finer figures per title and for
      Spirit Island. The import stays by hand. The history imported on 2027-01-01 was lost at the update because v53 dropped v52's table:
      v54 only adds, a test seeds every v53 table and checks that no row is lost, and an import asks for persistent storage.
      "Essential" (owner, 2027-01-02: about 15 plays): owned, not an expansion, 15 plays or more at more than one table size;
      marked ★ and filtered in "I miei giochi" (`ESSENTIAL_PLAYS` in `owned.ts`).
      Status (owner, 2027-01-02): "I miei giochi" is split by the status in BG Stats (owned, preordered, had once, neither), with a
      mark and a filter for the copies to sell or swap; it needs a new import. The wishlist flags are not read.
      Shareable (owner, 2027-01-02; it was owner-only until then): BUILT, public and a solo app (`app/only/giochi/`). Whoever opens it
      imports their own BG Stats file, which stays on their device: no table, no sync. The money from Soldi is only for the
      signed-in owner. To try on the phone: install, icon, offline.
- [ ] **🧳 Trips** (`/viaggi`, public, solo app) BUILT 2027-01-02 (owner's idea), **waits for his test on a real trip**: one card per trip,
      Ferrara only; the visitor's own plan is a `.json` kept on the device, or a link that carries it
      (`?piano=`, after the #). Since 2027-01-02 also an offline map with the walk. More features only when there is a second trip.
- [ ] **🗓️ Countdowns & dates** [sonnet] — birthdays, renewals, trips; home
      grid badge shows the nearest one ("Trip in 12d"), reusing the live
      badge pattern. Effort S.
- [ ] **🧹 Chores rotation** [sonnet] — recurring household tasks that
      alternate between partners ("whose turn is the bathroom"); shared and
      assignable, unlike habits; reuses `project_members` sharing as-is.
      Effort M.
- [ ] **🔁 Subscriptions + 🚗 Vehicle log as one "recurring due" engine** [sonnet/opus] — both are
      NOTE 2026-12-14: subscriptions are now found from the transactions (Soldi MO22/MO30); redefine this as the vehicle part (bollo, assicurazione, revisione) when reached.
      next-due rollups (bills, revisione, bollo, insurance, service). Build one engine, two views.
      Original notes in the archive. Chores needs a shared people table (from trips companions).

Infrastructure ideas:

- [ ] E2E encryption for synced files [opus]
