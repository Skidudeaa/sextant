# CLAUDE.md

## Current state (2026-11-03)

Sextant, the codebase-orientation service, has been **hibernated since 2026-08-26** (`HIBERNATION.md`, docs/041). It is removed from every project on this machine and the `sextant` binary is unlinked. Run commands as `node /root/sextant/bin/intel.js <cmd>`.

Active work lives in two places:
- **Instruction compiler** (docs/052, handoff docs/053): `atoms compile --dry-run | replay | exposure` in `commands/atoms.js`. It splits CLAUDE.md files into atoms bound to the files they cite, so they can load as `.claude/rules/*.md` `paths` rules.
- **Jev lab** (docs/049, handoff docs/054): offline TypeSafe Jev experiments in `experiments/jev/`, the weekly correction loop `experiments/jev/loop.js` (docs/049 §14), the guard-trial hook `experiments/jev/guard-hook.js`, and the context ledger (`commands/ledger.js`, `ledger/registry.json`, docs/050).

At session start, read `JOURNAL.md` (tail plus `## GRAVEYARD`) and the latest handoff. Do not re-propose a graveyard item without stating what changed.

## Commands

```bash
node bin/intel.js atoms replay --roots /root/jan25,/root/defGen2 [--days N] [--json]
node bin/intel.js atoms compile --dry-run --roots /root/jan25
node bin/intel.js ledger census
npm test        # test/*.test.js plus experiments/jev/*.test.js
```

CommonJS, no build step.

## Standing rules

- Do not `npm link` sextant. Do not delete `refs/archive/pre-push-protection-20261028`.
- somaNotes transcripts carry PHI: print aggregates only. Keep somaNotes out of hooks unless the owner says otherwise.
- jan25's `.claude/settings.local.json` holds plaintext MongoDB credentials. Never copy them anywhere.
- Two hooks run from this checkout. The `InstructionsLoaded` exposure hook (jan25, defGen2, theLongWay, sextant) runs `node /root/sextant/bin/intel.js atoms exposure`. The PostToolUse Bash relay (jan25, defGen2, somaNotes, since 2026-11-03) runs `node /root/sextant/bin/intel.js atoms relay` and delivers the `.claude/rules` that a command or a git diff/show reaches. A checkout without `commands/atoms.js` breaks both. Remove the relay by deleting its PostToolUse group from that repo's `.claude/settings.local.json`; backups are in /root/scratch/20261103-relay-settings-backup.
- Root's crontab runs `node experiments/jev/loop.js run` from this checkout every Monday at 06:00 Chicago time. It sends a week of transcript excerpts from the six `correction.ROOTS` repos to TypeSafe and writes `.planning/jev/loop/digest-<date>.md`. Remove its two crontab lines to stop it (command in docs/054). Kill review 2026-12-21 (docs/054).
- The retrieval-era service (CLI, hooks, MCP server, watcher, their tests and eval fixtures) was archived on 2026-11-03 at the tag `archive/retrieval-era-2026-11-03`; restore a file with `git show archive/retrieval-era-2026-11-03:<path>`. `lib/` keeps the modules the Jev experiments and the atoms/ledger instruments still import.
- New `commands/*.js` export `{ run }` taking `ctx = { argv, roots, root }`. Hook commands that read `process.cwd()` must be whitelisted in `test/command-conventions.test.js`.

## Hook output channels

| Channel | Reaches |
|---|---|
| SessionStart / UserPromptSubmit stdout | Claude's context |
| PostToolUse plain stdout | Debug log only |
| PostToolUse `hookSpecificOutput.additionalContext` JSON (10k cap) | Claude's context |
| Hook stderr | Nobody |
| `statusLine` | The user only |

## Retrieval-era reference

The code it describes is at the tag `archive/retrieval-era-2026-11-03`. `docs/ARCHITECTURE.md` holds the full description of the hibernated service: the pipeline (extractors, resolver, graph, intel, summary, retrieve, watcher, classifier, MCP server, freshness gate, telemetry, blast-radius lane, subagent orientation, the context-coherence arc), per-repo state in `.planning/intel/`, key design decisions, the eval harness and its baselines, and `init --codex` / `--kimi` wiring. Read the section for a module in `lib/` before editing it.

What not to add: embeddings or vector search, LLM calls in the retrieval pipeline, semantic (LSP-like) claims, summaries over 2200 chars, hook UI on stderr.
