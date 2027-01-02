# Data formats: the files the dashboard reads

The dashboard reads files, not tools. Anything that can write one of these files can feed it: a bank export, another
app, a script. This page is the target for whoever writes such a connector.

- The samples below are **invented**. Real files stay in `~/life`, never in this repo.
- `src/lib/dataFormats.test.ts` reads every sample here with the real parser, so page and code cannot drift apart.
  Changing a format means changing its parser, its sample and, for JSON, its `version`.
- The parser is the full rule (length caps included). A wrong row is never skipped: the whole file is refused and each
  problem is named. Only the emoji list ignores its bad rows.

| File | In `~/life/` | Read by | Parser | Version |
|---|---|---|---|---|
| `monthly-totals.csv` | `money/data` | `sync:soldi:link` | `money/moneyCsv.ts` | none |
| `category-macros.tsv`, `category-groups.tsv`, `category-emoji.tsv` | `money/data` | `sync:soldi:link` | `money/moneyGroups.ts` | none |
| `transactions.csv` | `money/data` | `sync:transazioni:link` | `money/txCsv.ts` | none |
| `account-balances.csv` | `money/data` | `sync:patrimonio:link` | `money/balancesCsv.ts` | none |
| `dashboard.json`, screen time | `_sync/screentime` | `sync:screen:link` | `life/model/screenDays.ts` | 1 |
| `dashboard.json`, sessions | `_sync/notion-sessions` | `sync:auto:link` | `life/model/autoDays.ts` | 1 |
| `dashboard.json`, people reached | `_sync/chats-reach` | `sync:auto:link` | `life/model/autoDays.ts` | 1 |
| `engines-history.json` | `_sync/dashboard` | `sync:engines:link` | `life/model/engineHistory.ts` | none |

Parsers are under `src/projects/`. Not here: what a person or a command writes (week plan, day focus: see
[HANDOFF-life.md](HANDOFF-life.md)), the to-dos (`_sync/todos/todos.json`, described beside it, read by `scripts/todosFile.ts`), the lines closed in Things (`life/model/ticks.ts`, it pairs them with the plan), and
what the dashboard writes itself (`budgets-dashboard.csv`).

## Rules for every CSV

- UTF-8, comma separated, the exact header as first line, at least one row. Quotes as in RFC 4180: a field with a comma,
  a quote or a line break goes in `"…"`, a quote inside is doubled.
- Money is in euros with a dot and at most 2 decimals, no thousands separator, no currency sign: `-1234.50`. Plus is
  money in, minus is money out.
- Days are `YYYY-MM-DD`, months `YYYY-MM`.

## Monthly totals

One row per month and category; the pair must be unique.

| Column | Meaning | Empty |
|---|---|---|
| `month` | the month | no |
| `category` | the category's name | no |
| `kind` | `income`, `spend`, `oneoff` (a one-off cost), `pass` (loans and refunds: neither income nor spending), `auto` (income or spending by the sign of its total) | no |
| `amount` | the month's total, signed | no |
| `budget` | that month's limit, signed like `amount` | yes: no budget |

```csv monthly-totals.csv
month,category,kind,amount,budget
2030-01,Stipendio,income,1500.00,
2030-01,Spesa,spend,-210.35,-250
2030-01,"Regali, feste",oneoff,-40.5,
```

### The category map

Three tab-separated files next to the totals. The first two are required. Every macro used in the first must be in the
second; `uber` is `need`, `want`, `debiti`, `gestioni`, or `-` for none. Extra columns are ignored.

```tsv category-macros.tsv
category	macro	note
Spesa	Casa	
Regali, feste	Svago	invented
```

```tsv category-groups.tsv
macro	uber
Casa	need
Svago	want
Giri	-
```

`category-emoji.tsv` is optional, and a row without a usable emoji is ignored.

```tsv category-emoji.tsv
category	emoji
Spesa	🛒
```

## Transactions

One row per transaction. Two identical rows are two transactions. Transfers between own accounts must be left out.

| Column | Meaning | Empty |
|---|---|---|
| `date` | the day | no |
| `account` | the account's name | no |
| `category` | the category's name, as in the totals | no |
| `title` | free text | yes |
| `note` | free text | yes |
| `amount` | signed | no |

```csv transactions.csv
date,account,category,title,note,amount
2030-01-04,Conto,Spesa,Mercato,,-18.20
2030-01-04,Contanti,Spesa,,"pane, latte",-3.5
```

## Account balances

One row per month and account; the pair must be unique.

| Column | Meaning | Empty |
|---|---|---|
| `month` | the month | no |
| `account` | the account's name | no |
| `group` | `liquidita`, `risparmi`, `investimenti` | no |
| `balance` | at the end of the month, signed; for investments what was put in, not the market value | no |

```csv account-balances.csv
month,account,group,balance
2030-01,Conto,liquidita,820.15
2030-01,Fondo,investimenti,1000
```

## Screen time

One object per day, each day once. Every duration is in whole seconds.

| Field | Meaning | Missing |
|---|---|---|
| `date` | the day | no |
| `mac`, `iphone`, `night` | seconds per device, and at night | no |
| `ipad` | seconds | 0 |
| `partial` | `true` while the day is not complete | `false` |
| `claude` | `active` seconds, counts of `messages`, `sessions`, `night_messages`, and `projects` (name → seconds) | 0 or empty |
| `categories` | name → seconds on `mac`, `iphone`, `ipad` | empty |
| `apps` | for `iphone`, `ipad`, `mac`, `web`: name → seconds | empty |

```json screentime
{
  "version": 1,
  "days": [
    {
      "date": "2030-01-04",
      "partial": false,
      "mac": 7200,
      "iphone": 3600,
      "night": 300,
      "claude": { "active": 1800, "messages": 12, "sessions": 2, "night_messages": 0, "projects": { "prova": 1800 } },
      "categories": { "Lettura": { "mac": 600, "iphone": 900 } },
      "apps": { "iphone": { "Libri": 900 }, "mac": { "Editor": 5400 } }
    }
  ]
}
```

## Sessions per day

Training done per day. A day or a sport left out means 0. Only `climb` and `run` exist; another name is refused. `today`
is the day the file was made.

```json sessions
{
  "version": 1,
  "kind": "sessions",
  "today": "2030-01-05",
  "days": { "2030-01-03": { "climb": 1 }, "2030-01-04": { "climb": 1, "run": 1 } }
}
```

## People reached per day

A count per day, never names. Write 0 for a day with nobody: a day left out keeps the number imported
before, if there was one.

```json reach
{
  "version": 1,
  "kind": "reach",
  "today": "2030-01-05",
  "days": { "2030-01-04": 0, "2030-01-05": 3 }
}
```

## Engine history

One object per ISO week, each week once. Counts only, no text. An unknown field is refused.

| Field | Meaning | Missing |
|---|---|---|
| `generated`, `note` | when it was made; free text, never stored | yes |
| `week` | ISO week, `2030-W01` | no |
| `work` | number of `lines`, and `share`: engine → whole percent | no |
| `talk` | number of `messages`, and `share` | 0 |
| `habitsDone` | engine → habits done | empty |
| `health` | `climbs`, `climbsUnticked`, `climbMin` (minutes), `runs`, `runKm`: 0 when missing; `climbVote` (0 to 10), `mealDays` (0 to 7): `null` when not known | the object itself: no |

The engine names are the keys of `ENGINES` in `src/lib/lifeEngines.ts`; `share` also takes `me` and `system`.

```json engines-history.json
{
  "generated": "2030-01-07",
  "weeks": [
    {
      "week": "2030-W01",
      "work": { "lines": 40, "share": { "me": 60, "system": 40 } },
      "talk": { "messages": 10, "share": { "me": 100 } },
      "habitsDone": {},
      "health": { "climbs": 2, "climbsUnticked": 0, "climbMin": 150, "climbVote": 7.5, "runs": 1, "runKm": 5.2, "mealDays": null }
    }
  ]
}
```
