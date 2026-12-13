import ResolverModule from '@forge/resolver';
import apiModule, { route } from '@forge/api';
import { analyzeIssue, decisionRecord } from './analyze.js';

const Resolver = ResolverModule.default || ResolverModule;
const api = apiModule.default || apiModule;
const resolver = new Resolver();

async function fetchIssue(key) {
  const res = await api.asApp().requestJira(route`/rest/api/3/issue/${key}`, {
    headers: { Accept: 'application/json' }
  });
  if (!res.ok) throw new Error(`Jira API ${res.status}`);
  return res.json();
}

resolver.define('getAnalysis', async (req) => {
  const key = req.context.extension.issue.key;
  return analyzeIssue(await fetchIssue(key));
});

resolver.define('postDecisionRecord', async (req) => {
  const key = req.context.extension.issue.key;
  const analysis = analyzeIssue(await fetchIssue(key));
  const body = {
    body: { type: 'doc', version: 1, content: decisionRecord(analysis).split('\n').map(line => ({
      type: 'paragraph',
      content: line ? [{ type: 'text', text: line }] : []
    })) }
  };
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}/comment`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`Comment failed ${res.status}`);
  return { posted: true, score: analysis.score };
});

export const handler = resolver.getDefinitions();

// Rovo action: other agents can audit any issue by key.
export async function auditIssueAction(payload) {
  const key = payload?.inputs?.issueKey || payload?.issueKey;
  if (!key) return { error: 'issueKey is required' };
  const a = analyzeIssue(await fetchIssue(key));
  return { issueKey: a.key, score: a.score, grade: a.grade,
    findings: a.findings.map(f => `${f.severity}: ${f.title} — ${f.fix}`) };
}
