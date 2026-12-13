import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Text, Heading, Button, Stack, Badge, SectionMessage } from '@forge/react';
import { invoke } from '@forge/bridge';

const App = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [posted, setPosted] = useState(false);
  useEffect(() => { invoke('getAnalysis').then(setData).catch(e => setError(String(e))); }, []);
  if (error) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!data) return <Text>Scanning context…</Text>;
  return (
    <Stack space="space.150">
      <Heading as="h3">🧭 {data.score}/100 — {data.grade}</Heading>
      <Text>{data.stats.comments} comments · {data.stats.links} links{data.stats.staleDays !== null ? ` · updated ${data.stats.staleDays}d ago` : ''}</Text>
      {data.findings.length === 0 && <SectionMessage appearance="success"><Text>No context gaps. Ship it.</Text></SectionMessage>}
      {data.findings.map((f, i) => (
        <Stack key={i} space="space.050">
          <Text><Badge appearance={f.severity === 'high' ? 'removed' : f.severity === 'medium' ? 'primary' : 'default'}>{f.severity}</Badge> {f.title}</Text>
          <Text>{f.detail} Fix: {f.fix}</Text>
        </Stack>
      ))}
      <Button appearance="primary" isDisabled={posted}
        onClick={() => invoke('postDecisionRecord').then(() => setPosted(true))}>
        {posted ? 'Decision record posted ✓' : 'Post decision record'}
      </Button>
    </Stack>
  );
};
ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
