# 🧭 Context Debt Radar — Codegeist 2026

**AI can think. It cannot know what your team never wrote down.**

Every stalled sprint has the same root cause: the decision was made in a hallway, the acceptance criteria live in one engineer's head, and the blocker was mentioned once in a comment three weeks ago. Context Debt Radar is a Forge app that audits any Jira issue for missing context — owner, acceptance criteria, recorded decisions, links, blockers, staleness, risk signals — and turns it into one score, a ranked list of gaps with concrete fixes, and a one-click decision record posted back to the issue.

No LLM, no external API, no data leaves Atlassian. Deterministic rules a judge can verify, running on Forge with two scopes.

## Why it wins the rubric
- **Technological Implementation (20%)** — real Jira REST reads, ADF parsing, resolver + UI Kit panel, a Rovo agent (`rovo:agent`) with a reusable `action` and a `rovo:skill` playbook (bonus: Best Agents).
- **Design (20%)** — one panel, one score, severity badges, one button. Complete product loop: audit → fix list → decision record on the issue.
- **Potential Impact (20%)** — every software team has context debt; the fix list is actionable in minutes, not a dashboard to admire.
- **Innovation (20%)** — treats *missing context* as measurable debt with interest (staleness), instead of another AI summarizer.
- **Presentation (20%)** — 3-minute demo: bad issue scores 25 (15 once stale), fix it live, score jumps to 85, Rovo agent audits by key.

## Run / test the core
```bash
npm test        # 3/3 — empty issue, complete issue (100), blocked+stale
```

## Deploy (free)
```bash
npm install -g @forge/cli@latest   # Node >= 22.23.4
forge login                        # Atlassian email + API token (free account)
forge register                     # in this folder; writes the real app.id into manifest.yml
npm install && npm test            # 3/3
forge lint
forge site provision               # free seeded demo site (Jira+Confluence+Rovo, 90 days)
forge deploy                       # development environment
forge install --demo-site
forge deploy -e production         # judges install the production version
```
Installation link for judges: Developer Console → app → **Distribution** → Edit distribution controls → **Sharing** (NOT "Sharing within organization") → save → choose **Jira** → copy installation link. Then: Devpost submission (category **Apps for Software Teams**, bonus **Best Agents – Rovo**), public YouTube demo < 5 min, installation link + instructions. Deadline **22 Dec 2026 15:00 EST = 23 Dec 04:00 WITA**. Full step-by-step: `../DEPLOY-CHECKLIST.md`; demo seed issues: `../DEMO-SEED.md`.

## Architecture
- `src/analyze.js` — pure scoring engine (unit-tested, no Forge deps)
- `src/index.js` — resolver (`getAnalysis`, `postDecisionRecord`) + Rovo action handler
- `src/frontend.jsx` — UI Kit issue panel
- `skills/context-audit/SKILL.md` — Rovo skill packaging the action
- Scopes: `read:jira-work`, `write:jira-work` only.
