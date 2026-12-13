import { test } from 'node:test';
import assert from 'node:assert';
import { analyzeIssue, decisionRecord } from '../src/analyze.js';

const NOW = Date.parse('2026-12-13T00:00:00Z');
const adf = (t) => ({ type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] });

test('empty issue scores low with high findings', () => {
  const a = analyzeIssue({ key: 'X-1', fields: { summary: 'Fix it', status: { name: 'To Do' }, updated: '2026-11-01T00:00:00Z' } }, NOW);
  assert.ok(a.score < 40, `score ${a.score}`);
  assert.ok(a.findings.some(f => f.title === 'No owner'));
  assert.ok(a.findings.some(f => f.title === 'No acceptance criteria'));
});

test('complete issue scores 100', () => {
  const a = analyzeIssue({ key: 'X-2', fields: {
    summary: 'Ship checkout', assignee: { displayName: 'Ana' }, status: { name: 'In Progress' },
    updated: '2026-12-12T00:00:00Z', duedate: '2026-12-20', priority: { name: 'High' },
    description: adf('Problem: checkout drops 8% of carts on mobile Safari. Scope: payment step only. Acceptance criteria: Given a saved card, When the user taps Pay, Then confirmation shows within 3 seconds. We decided to ship behind a flag.'),
    issuelinks: [{ type: { name: 'Relates' }, outwardIssue: { key: 'X-9' } }],
    comment: { comments: [{ body: adf('Decision approved by Ana on 12 Dec.'), created: '2026-12-12', author: { displayName: 'Ana' } }] }
  } }, NOW);
  assert.equal(a.score, 100);
  assert.equal(a.findings.length, 0);
});

test('blocked + stale detected; record renders', () => {
  const a = analyzeIssue({ key: 'X-3', fields: {
    summary: 'API', assignee: { displayName: 'Bo' }, status: { name: 'In Progress' },
    updated: '2026-11-20T00:00:00Z', description: adf('x'.repeat(120)),
    issuelinks: [{ type: { name: 'Blocks' }, inwardIssue: { key: 'X-4' } }],
    comment: { comments: [] }
  } }, NOW);
  assert.ok(a.findings.some(f => /Blocked by/.test(f.title)));
  assert.ok(a.findings.some(f => /Stale/.test(f.title)));
  assert.match(decisionRecord(a), /Context Debt Radar/);
});
