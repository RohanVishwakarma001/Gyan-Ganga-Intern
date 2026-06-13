import { useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Linkedin, CheckCircle2, XCircle, Copy } from 'lucide-react';
import Page from '../components/Page.jsx';
import { Card, Button, Field, Input, Textarea, Badge } from '../components/ui.jsx';
import { api, apiError } from '../lib/api.js';

export default function LinkedinOptimizer() {
  const [form, setForm] = useState({ headline: '', about: '', experience: '', targetRole: '' });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const run = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/tools/linkedin', form);
      setResult(data);
    } catch (err) {
      toast.error(apiError(err, 'Optimization failed'));
    } finally {
      setLoading(false);
    }
  };

  const copy = (t) => { navigator.clipboard.writeText(t); toast.success('Copied!'); };
  const s = result?.suggestions;

  return (
    <Page className="container-app py-12">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/40 grid place-items-center text-blue-600"><Linkedin /></div>
        <div>
          <h1 className="font-display text-3xl font-bold">LinkedIn Optimizer</h1>
          <p className="text-muted">Rewrite your headline & About, with a completeness score and engagement tips.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-8">
        <Card className="p-6">
          <form onSubmit={run}>
            <Field label="Target role"><Input value={form.targetRole} onChange={(e) => setForm({ ...form, targetRole: e.target.value })} placeholder="Frontend Engineer" /></Field>
            <Field label="Current headline"><Input value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="Your current LinkedIn headline" /></Field>
            <Field label="About section"><Textarea value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} placeholder="Paste your About section…" /></Field>
            <Field label="Experience bullets"><Textarea value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="Paste a few experience bullets…" /></Field>
            <Button type="submit" loading={loading} className="w-full">Optimize my profile</Button>
          </form>
        </Card>

        <div>
          {!result ? (
            <Card className="p-10 text-center h-full grid place-items-center">
              <div><Linkedin className="mx-auto text-blue-300" size={40} /><p className="text-muted mt-3">Your suggestions will appear here.</p></div>
            </Card>
          ) : (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <Card className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted">Profile completeness</p>
                  <p className="font-display text-4xl font-extrabold gradient-text">{result.score}%</p>
                </div>
                <Badge tone="blue">engine: {result.engine}</Badge>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between mb-2"><h3 className="font-semibold">Suggested headline</h3>
                  <button onClick={() => copy(s.rewrittenHeadline)} className="text-muted hover:text-brand-600"><Copy size={15} /></button></div>
                <p className="text-sm p-3 rounded-lg bg-brand-50 dark:bg-brand-900/30">{s.rewrittenHeadline}</p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between mb-2"><h3 className="font-semibold">Improved About</h3>
                  <button onClick={() => copy(s.improvedAbout)} className="text-muted hover:text-brand-600"><Copy size={15} /></button></div>
                <p className="text-sm p-3 rounded-lg bg-brand-50 dark:bg-brand-900/30 whitespace-pre-line">{s.improvedAbout}</p>
              </Card>

              <Card className="p-6">
                <h3 className="font-semibold mb-3">Checklist</h3>
                <ul className="space-y-2">
                  {s.completenessChecklist?.map((c) => (
                    <li key={c.label} className="flex items-start gap-2 text-sm">
                      {c.ok ? <CheckCircle2 size={16} className="text-emerald-500 mt-0.5" /> : <XCircle size={16} className="text-red-500 mt-0.5" />}
                      <span>{c.label}{!c.ok && <span className="text-muted"> — {c.hint}</span>}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-6">
                <h3 className="font-semibold mb-3">Engagement tips</h3>
                <ul className="space-y-1 text-sm text-muted list-disc pl-5">{s.engagementTips?.map((t, i) => <li key={i}>{t}</li>)}</ul>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </Page>
  );
}
