---
name: context-audit
description: Audit a Jira issue for missing context before sprint planning, handoff, or escalation.
allowed-tools: audit-issue-context
---

# Context audit

When a user asks whether an issue is ready, clear, or safe to hand off:
1. Call `audit-issue-context` with the issue key.
2. Report the score and grade first.
3. List high-severity gaps, then the single most valuable fix.
4. Never invent context that is not on the issue; missing means missing.
