# Arabic (arabo) — atomic log (ROADMAP L24, rules of L22)

One line per task: module, score (accuracy / phonetics, inline review against `rubric.md` and the course legend), fixes.

- 2026-12-18 AR1 `ar-alfabeto` + course skeleton (index.ts, registry, pron.ts, respell.ts + respell.test.ts: harakat
  on every word, syllables = harakat, MSA stress rule, consonant skeleton; Arabic glyphs scaled by an
  `@font-face` unicode-range in `src/index.css`). Inline review: accuracy 9/10, phonetics 9/10. Fixed in review:
  وَرْدَة splits into four pieces (د does not join left either), not three. Open for a reviewer: stress of
  Egyptian/Levantine variants (course states the MSA rule), the ʿayn description.
- 2026-12-18 AR2 `ar-pron`: 9 minimal pairs (ك/ق, ه/ح, ح/خ, ء/ع, س/ص, ت/ط, د/ض, ث/س, ذ/ز), throat sounds, emphatics and
  vowel colour, length (جَمَل/جَمَال, حَمَام/حَمَّام), stress rule with examples, pausal vs full form, al- in
  connected speech (fil-bayt, fish-shams: prose, not bracket pairs), ق in the dialects. Inline review:
  accuracy 9/10, phonetics 9/10. Fixed in review: ق described against the uvula; هَلْ glossed as the yes/no particle.
