# brief-linter

A CLI that tells a requester why their brief will get bad entries.
Made for a paid Taskmarket bounty (TSK-JD3SMSA6).

Run one command on a draft brief and get a specific list of fixes
before you post it. 14 rules, each with a one-line fix and the reason
the rule exists. Rules are traceable to the Taskmarket brand-kit fact
sheet or to real failure modes on the public board.

## Install

Node 20 or newer. No dependencies.

```sh
git clone https://github.com/junobebe2-ux/brief-linter.git
cd brief-linter
node brief-linter.mjs --rules
```

## Usage

```sh
node brief-linter.mjs <brief.md>
```

Exit 0 when the brief is clean, 1 when rules are broken,
2 on a usage error (missing file, bad flags).

## Worked examples

### 1. A clean brief

```sh
node brief-linter.mjs samples/brief-clean.md
```

```
Clean: 0 of 14 rules broken.
```

A one-page FAQ brief with an outcome, named deliverables, a reward
band, a deadline, escrow terms, a judging section and an acceptance
checklist. Its real output is in `samples/brief-clean.output.txt`.

### 2. A brief that fails on four rules

```sh
node brief-linter.mjs samples/brief-fails-four.md
```

```
✗ judging-stated: How entries are judged is stated
✗ no-hype-words: No banned hype words
✗ deadline-stated: Deadline stated
✗ escrow-explained: Escrow and release terms stated
4 of 14 rules broken.
```

Full output with fixes and reasons: `samples/brief-fails-four.output.txt`.

### 3. A brief that fails on one subtle rule

```sh
node brief-linter.mjs samples/brief-fails-subtle.md
```

```
✗ no-invented-numbers: No invented numbers
  found: invented claim: "10,000 agents"
1 of 14 rules broken.
```

Everything else is in place. One invented user count is the only
break. Full output: `samples/brief-fails-subtle.output.txt`.

## Rules

All 14 rules live in `rules.json` with their fix, reason and source.
Add a rule there and a matching check in `brief-linter.mjs`
(the `CHECKS` map, keyed by rule id).

## Files

- `brief-linter.mjs` — the linter, 142 lines, no dependencies
- `rules.json` — 14 machine-readable rules
- `samples/` — three briefs, each with its real linter output
- `card-1080x1350.png` — the linter output on the failing brief
- `notes.txt` — tools, credits and how this differs from earlier entries

## Licence

MIT. The Taskmarket brand guidance this follows is the public brand
kit for Taskmarket bounties; no kit assets are copied into this repo.
