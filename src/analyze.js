// Pure, testable core: turns Jira issue context into a Context Debt score.
// No LLM, no external calls — deterministic rules a judge can verify.
const DAY = 86400000;
const DECISION_WORDS = /\b(decided|decision|agreed|we will|final|approved|rejected|chosen|go with)\b/i;
const ACCEPTANCE = /\b(acceptance criteria|given\b.*\bwhen\b.*\bthen|definition of done|success criteria)\b/i;
const RISK_WORDS = /\b(blocked|waiting on|dependency|depends on|risk|unknown|tbd|to be decided)\b/i;

function textOf(adf) {
  if (!adf) return '';
  if (typeof adf === 'string') return adf;
  let out = '';
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (n.type === 'text') out += n.text + ' ';
    (n.content || []).forEach(walk);
  };
  walk(adf);
  return out.trim();
}

export function analyzeIssue(issue, now = Date.now()) {
  const f = issue.fields || {};
  const comments = (f.comment?.comments || []).map(c => ({
    body: textOf(c.body), created: c.created, author: c.author?.displayName || 'Someone'
  }));
  const links = f.issuelinks || [];
  const desc = textOf(f.description);
  const allText = desc + ' ' + comments.map(c => c.body).join(' ');
  const findings = [];
  let score = 100;

  const add = (points, severity, title, detail, fix) => {
    score -= points;
    findings.push({ severity, title, detail, fix });
  };

  if (!f.assignee) add(15, 'high', 'No owner', 'Nobody is accountable for the next step.', 'Assign an owner before sprint planning.');
  if (!desc || desc.length < 80) add(15, 'high', 'Thin description', `Description is ${desc.length} characters — context lives in someone's head.`, 'Add problem, scope, and out-of-scope.');
  if (!ACCEPTANCE.test(allText)) add(15, 'high', 'No acceptance criteria', 'Done is not defined anywhere on this issue.', 'Add Given/When/Then or a Definition of Done.');
  if (!DECISION_WORDS.test(allText)) add(10, 'medium', 'No recorded decision', 'No decision language found in description or comments.', 'Record the decision and who made it (one click below).');
  if (links.length === 0) add(10, 'medium', 'Isolated issue', 'No linked issues — dependencies and duplicates are invisible.', 'Link blockers, epics, and related work.');
  const blockedBy = links.filter(l => /block/i.test(l.type?.name || '') && l.inwardIssue);
  if (blockedBy.length) add(10, 'high', `Blocked by ${blockedBy.length} issue(s)`, blockedBy.map(l => l.inwardIssue.key).join(', '), 'Escalate or re-sequence the work.');
  const staleDays = f.updated ? Math.floor((now - Date.parse(f.updated)) / DAY) : null;
  if (staleDays !== null && staleDays >= 14 && !/done|closed|resolved/i.test(f.status?.name || ''))
    add(10, 'medium', `Stale for ${staleDays} days`, 'Open issue with no update in two weeks.', 'Update status or close with a reason.');
  if (!f.duedate && /high|highest/i.test(f.priority?.name || ''))
    add(5, 'low', 'High priority, no due date', 'Urgency without a date is just anxiety.', 'Set a due date or lower the priority.');
  const riskMentions = comments.filter(c => RISK_WORDS.test(c.body)).length;
  if (riskMentions >= 2) add(5, 'medium', 'Repeated risk signals', `${riskMentions} comments mention blockers/unknowns.`, 'Name the risk owner and mitigation.');
  if (comments.length === 0) add(5, 'low', 'Silent thread', 'Zero comments — no discussion trail for the next person.', 'Post the current state in one comment.');

  score = Math.max(0, score);
  const grade = score >= 85 ? 'Ship-ready context' : score >= 65 ? 'Workable, gaps exist' : score >= 40 ? 'Context debt building' : 'Context emergency';
  return { key: issue.key, summary: f.summary || '', score, grade, findings,
    stats: { comments: comments.length, links: links.length, staleDays } };
}

export function decisionRecord(analysis, author = 'Context Debt Radar') {
  const lines = analysis.findings.map(x => `- [${x.severity}] ${x.title}: ${x.fix}`).join('\n') || '- No gaps found.';
  return `🧭 Context Debt Radar — score ${analysis.score}/100 (${analysis.grade})\n\nGaps to close:\n${lines}\n\nRecorded by ${author}. Update this comment when a decision is made: Decision / Owner / Date / Revisit if.`;
}
