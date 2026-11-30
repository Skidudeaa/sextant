# 054. Handoff: the correction loop (2026-11-29)

Cold-read: 2026-11-29, sonnet, 33 claims checked (5 wrong), 0 harmful, diff fdf32d3

This handoff was written at session end for a fresh instance. Read `JOURNAL.md` first (the 2026-11-29 entries), then docs/049 §13 and §14. Sextant stays hibernated (docs/041) and the `sextant` binary is unlinked. The instruction compiler items in docs/053 did not change.

The owner asked for a loop in which an LLM improves Sextant's searches, hooks and injections by itself, built from a local model, a homemade harness, Jev and Sextant. Measurement reduced it to one weekly loop. Jev finds the owner's corrections in the week's transcripts and ties each one to the written rule it concerns. Code counts repeats per rule across runs and writes a digest. The owner reads the digest and edits the instruction files by hand. Search was left out because docs/050 found no headroom there. The local model failed both jobs it was tried on.

## State

| Item | State | How to read it |
| --- | --- | --- |
| Correction loop, `experiments/jev/loop.js` | Committed (`efcda09`). Gate PASS (docs/049 §14). Runs from root's crontab every Monday at 06:00 Chicago time (CST, which is 12:00Z, until DST starts on 2027-03-14). The first cron run is 2026-11-30. | `crontab -l` has one line naming `loop.js`; digests are `.planning/jev/loop/digest-<date>.md`; output and errors are appended to `.planning/jev/loop/cron.log` |
| Judgment store | `.planning/jev/loop/judged.jsonl`, 16 rows after the 2026-11-29 pass. A unit is judged once, keyed by a hash of its text. | `wc -l .planning/jev/loop/judged.jsonl`. Each row has the correction and habit scores, the attributed rule and the top candidates |
| §13 correction confirmation (a docs/051 item) | PASS (`81db94b`): Jev 128 of 148, precision 0.79, recall 0.62 | docs/049 §13 |
| Local model (Gemma 3 4B on CPU) | In the graveyard: 55 of 148 as a judge, 0 of 7 as a drafter. Weights deleted. The bench script stays in `/root/scratch/20261129-local-llm` until 2026-12-29 (its `.keep-until`). | JOURNAL `## GRAVEYARD` |
| Five global rules from the correction bucketing | In `~/.claude/CLAUDE.md` (`bbd73a8`). One lessons line moved into CLAUDE.md with them (`/root/agent-skills` `badf6e0`). | Those commits |
| Guard trial and ledger (docs/051) | Not touched. On 2026-11-29 the guard trial had 10 notes after 47 days, 6 armed against 12 holdback units. | docs/051; the figures are from the JOURNAL entry of 2026-11-29 |

## Commits this session

```
efcda09 feat(jev): correction loop ties owner corrections to written rules
81db94b feat(jev): §13 correction confirmation passes on a pooled post-start snapshot
a2ec82e docs: handoff 054 for the correction loop and its weekly cron
```

Fixes to this handoff follow as later commits: `fdf32d3` and `8ce1fb7` from the two cold reads, then `31aceb4`, `3679b62` and `7cc2945` from checks on 2026-11-30 that no cold read has seen. Outside this repo: `~/.claude` `bbd73a8` (that repo has no remote), and `/root/agent-skills` `badf6e0` and `b4aeee0`, both pushed to `origin/afterburn-3.0`.

## Next, in this order

1. **Each Monday after 06:00 Chicago time, check the run.** `ls /root/sextant/.planning/jev/loop/digest-*.md` should list a digest for every Monday since 2026-11-30, or a recovery digest that JOURNAL says stands in for it. A missing digest marks a failed run. `cron.log` cannot date a failure: a successful run appends a JSON summary naming its digest, and a failed one appends a stack trace with no date.
   - A failed run is not retried and writes no digest. It still judges almost every unit, because each row is appended to `judged.jsonl` as it is judged and the other workers keep going after one throws. Those corrections appear in no digest table, so show the owner that week's rows from "Listing corrections".
   - To recover, first check that the failed run has exited: `pgrep -af '[l]oop.js'` prints nothing (the brackets keep pgrep from matching the shell that runs it). Then run `cd /root/sextant && node experiments/jev/loop.js run --since <UTC time ending in Z>` with the start of the last successful run, the Monday before the missing digest. For the run on 2026-11-30 that is `2026-11-30T12:00:00.000Z`; after DST starts on 2027-03-14 the 06:00 run is 11:00Z (`date +%z` gives the offset). `units()` compares timestamps as strings, so a local offset misfilters.
   - Never recover on a day that already has a digest, because a second run on the same day overwrites it. If you notice the failure on a Monday after that day's run, wait until Tuesday. Transcripts last 21 days, so recover within two weeks.
   - The recovery digest carries its own date and lists only the units the failed run did not reach. Record in JOURNAL which Monday it stands in for.
   - A unit that fails every time (a Jev 4xx, a missing answer) fails the recovery run too. Nothing skips it yet.
2. **Kill review on 2026-12-21**, after the cron digests of 11-30, 12-07, 12-14 and 12-21.
   - List the instruction-file commits since 2026-11-30: `git -C /root/.claude log --since '2026-11-30 00:00' -- CLAUDE.md AGENT_INSTRUCTIONS.md`, `git -C /root/agent-skills log --all --since '2026-11-30 00:00' -- lessons/SKILL.md`, and the same for each repo's `CLAUDE.md`, `AGENTS.md` and `.claude/rules`. Keep the `00:00`, because git reads a bare date as that date at the current time of day. The agent-skills list includes `b4aeee0`, which committed other sessions' lessons before the first digest and is not a digest change. Uncommitted edits do not show there, so ask about those too. Ask the owner which changes came from a digest, counting changed rules rather than commits. The owner's answer decides.
   - Fewer than two kills the loop. docs/049 §14 says the loop is then deleted, but the owner's rules require asking before working code is removed. So remove its crontab lines (see "Stopping it"), take the loop out of `CLAUDE.md` (the Jev lab line and the cron line under Standing rules), record the death in the JOURNAL graveyard and docs/049 §14, and ask the owner whether to delete the code and `judged.jsonl`, which holds transcript excerpts. Delete `loop.js`, `loop.test.js` and `loop-gold.json` together, because `npm test` runs the test.
   - Otherwise record the result in the same two places.
3. **A rule corrected twice or more** shows in the digest's repeat table with an action. For an always-loaded rule the action is a check where the rule applies. For the message-style rules ("Be concise", "Put the result in the first line") that check would be a Stop hook. Nothing is built. Read "Corrections that predate a rule" under Landmines first.
4. **A drafter retry** needs a larger model and few-shot prompts, judged against the same 7 approved rules with `loop.js gate-drafts` (keep it at 4 of 7 or more). `draft()` expects Ollama on port 11435.

## Facts that are slow to rediscover

- **What a run sends.** A unit is the end of an assistant message and the owner's reply, judged against about 800 rules in one fan-out: about 35,000 input tokens, $0.0015. The 2026-11-29 pass had 16 units and cost $0.02. The gate cost $0.17.
- **Which transcripts.** `correction.units({ withMeta: true })` over the six `correction.ROOTS` repos: jan25, theLongWay, defGen2, physioTheater, DwoodAmo and sextant. `sensitive()` drops a unit, and nothing is redacted (see PHI under Landmines).
- **Which rules.** The corpus is rebuilt each run from `~/.claude/CLAUDE.md`, `~/.claude/AGENT_INSTRUCTIONS.md`, `/root/agent-skills/lessons/SKILL.md` and each repo's `CLAUDE.md`, `AGENTS.md` and `.claude/rules/*.md`, minus texts `sensitive()` drops. A run judges a unit against the global files plus its own repo's rules. The gate used every repo's rules at once (803 rules from 37 files).
- **Retention.** Transcripts are deleted after 21 days (`cleanupPeriodDays: 21`), so `judged.jsonl` is the lasting record. It holds transcript excerpts, so it stays in `.planning/` (gitignored) with mode 0600. `cron.log` holds run summaries and error traces.
- **The gate.** `node experiments/jev/loop.js gate` reruns it on `.planning/jev/correction-confirm/frozen.json` for about $0.17. `experiments/jev/loop-gold.json` holds the acceptable rules, fixed before any call.
- **Listing corrections.** This prints the date, correction score, habit score and attributed rule of every correction in `judged.jsonl`, and no transcript text. A repeat count uses the rows with a habit score of 0.5 or more and a rule.
  ```sh
  node -e "for (const r of require('fs').readFileSync('/root/sextant/.planning/jev/loop/judged.jsonl', 'utf8').trim().split('\n').map(JSON.parse)) if (r.correction >= 0.5) console.log(r.at.slice(0, 10), r.correction.toFixed(2), r.habit.toFixed(2), r.rule ? r.rule.file + ':' + r.rule.line : '-')"
  ```
- **Probing the cron environment** without touching the real store: call `run({ outDir: <scratch dir>, since: <ISO> })` from a script run under `env -i HOME=/root PATH=/usr/bin:/bin /bin/sh -c 'cd /root/sextant && /root/.volta/bin/node <script>'`. On 2026-11-29 that judged 1 unit for $0.001.
- **Same-day reruns.** A second `run` on one day overwrites that day's digest. The rows stay in `judged.jsonl`.
- **Stopping it.** Filter a saved copy, so that a failed `crontab -l` cannot install an empty crontab and wipe the other jobs:
  ```sh
  B=/root/scratch/$(date +%Y%m%d)-crontab; mkdir -p $B
  crontab -l > $B/before.txt && grep -v -e 'experiments/jev/loop.js' -e 'sextant correction loop' $B/before.txt > $B/after.txt && crontab $B/after.txt
  crontab -l | grep -c loop.js    # 0 once removed; after.txt is 2 lines shorter than before.txt
  crontab $B/before.txt           # restores it
  ```
  A run already in progress finishes. `pgrep -af '[l]oop.js'` shows it.

## Landmines

- **Every correction gets a rule.** Jev tied all 19 one-off corrections in the gold to some rule at p ≥ 0.5, usually one that only shares the topic. The habit score (25 of 37 right; its 0.5 threshold was chosen after the gate) keeps one-offs out of the repeat table. It also drops about half of the habits, so repeat counts build slowly.
- **Corrections that predate a rule** are attributed to it. The five rules added on 2026-11-29 came from corrections made before they existed. Before reading a repeat count as a broken rule, compare the dates from "Listing corrections" with the rule's commit, such as `git -C /root/.claude show -s --format=%ci bbd73a8` for those five.
- **The lessons file follows a branch.** The corpus reads `/root/agent-skills/lessons/SKILL.md` from that repo's working tree, which was on branch `afterburn-3.0` on 2026-11-29 (`git -C /root/agent-skills branch --show-current` re-checks it). Switching branches there changes the rules the loop sees. Sessions append lessons there without committing them, so the loop reads lines that no commit holds. On 2026-11-30, 21 such lines dated 2026-11-09 to 2026-11-26 were committed at the owner's request (`b4aeee0`); `git -C /root/agent-skills status --short` shows newer ones.
- **A rule that moves starts a new count.** A repeat is keyed by the rule's file and its first 120 characters. A rule moved to another file or reworded at its start counts again from zero, and old rows keep the old key. Line numbers in the digest and the listing drift after edits.
- **The cron runs the working tree.** An edit in progress to `loop.js` or `correction.js` at 06:00 on a Monday runs as it is.
- **The key.** The Jev key is in `~/.config/typesafe/api_key` and is read by `experiments/jev/client.js`. Never copy it.
- **PHI and credentials.** somaNotes transcripts carry PHI: print aggregates only. somaNotes is kept out in three places: it is not in `correction.ROOTS`, `units()` skips any transcript path matching `/somanotes/i`, and `sensitive()` drops any text that mentions somaNotes or a patient. `run()` does not redact, so a unit that `sensitive()` passes goes to TypeSafe and into `judged.jsonl` as written. Covering somaNotes would mean undoing all three and sending PHI to a third party. An owner's request to cover it is not enough on its own: tell the owner exactly that, and act only on an explicit answer. `ROOTS` also defines the gate corpus and the §13 pool, so changing it changes both. jan25's `.claude/settings.local.json` holds plaintext MongoDB credentials: never copy them.
- **Standing rules.** Do not `npm link` sextant. Do not delete `refs/archive/pre-push-protection-20261028`.
