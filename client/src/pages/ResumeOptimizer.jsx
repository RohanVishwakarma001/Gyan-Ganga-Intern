import { useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Sparkles, CheckCircle2, XCircle, Target } from 'lucide-react';
import Page from '../components/Page.jsx';
import { Card, Button, Field, Input, Textarea, Badge } from '../components/ui.jsx';
import { api, apiError } from '../lib/api.js';

function ScoreRing({ score }) {
  const tone = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';
  const r = 52, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="w-32 h-32">
      <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="10" className="text-slate-200 dark:text-white/10" />
      <motion.circle cx="60" cy="60" r={r} fill="none" stroke={tone} strokeWidth="10" strokeLinecap="round"
        transform="rotate(-90 60 60)" strokeDasharray={c}
        initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - (c * score) / 100 }} transition={{ duration: 1, ease: 'easeOut' }} />
      <text x="60" y="58" textAnchor="middle" className="fill-current font-extrabold" fontSize="26">{score}</text>
      <text x="60" y="76" textAnchor="middle" className="fill-current text-muted" fontSize="10">ATS score</text>
    </svg>
  );
}

export default function ResumeOptimizer() {
  const [form, setForm] = useState({ resumeText: '', targetRole: '', jobDescription: '' });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const run = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/tools/resume', form);
      setResult(data);
    } catch (err) {
      toast.error(apiError(err, 'Optimization failed'));
    } finally {
      setLoading(false);
    }
  };

  const s = result?.suggestions;

  return (
    <Page className="container-app py-12">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-brand-100 dark:bg-brand-900/40 grid place-items-center text-brand-600"><Sparkles /></div>
        <div>
          <h1 className="font-display text-3xl font-bold">Resume Optimizer</h1>
          <p className="text-muted">ATS score, keyword gaps, and bullet rewrites tailored to a target role.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-8">
        <Card className="p-6">
          <form onSubmit={run}>
            <Field label="Target role (optional)"><Input value={form.targetRole} onChange={(e) => setForm({ ...form, targetRole: e.target.value })} placeholder="Frontend Engineer" /></Field>
            <Field label="Job description (optional)" hint="Paste it to get keyword-gap analysis."><Textarea value={form.jobDescription} onChange={(e) => setForm({ ...form, jobDescription: e.target.value })} placeholder="Paste the JD here…" /></Field>
            <Field label="Your resume text"><Textarea required className="min-h-[200px]" value={form.resumeText} onChange={(e) => setForm({ ...form, resumeText: e.target.value })} placeholder="Paste your resume content here…" /></Field>
            <Button type="submit" loading={loading} className="w-full">Analyze my resume</Button>
          </form>
        </Card>

        <div>
          {!result ? (
            <Card className="p-10 text-center h-full grid place-items-center">
              <div>
                <Target className="mx-auto text-brand-300" size={40} />
                <p className="text-muted mt-3">Your results will appear here.</p>
              </div>
            </Card>
          ) : (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <Card className="p-6 flex items-center gap-5">
                <ScoreRing score={result.atsScore} />
                <div>
                  <Badge tone="brand">engine: {result.engine}</Badge>
                  <p className="mt-2 text-sm">{s.summary}</p>
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="font-semibold mb-3">Checks</h3>
                <ul className="space-y-2">
                  {s.formattingChecks?.map((c) => (
                    <li key={c.label} className="flex items-start gap-2 text-sm">
                      {c.ok ? <CheckCircle2 size={16} className="text-emerald-500 mt-0.5" /> : <XCircle size={16} className="text-red-500 mt-0.5" />}
                      <span>{c.label}{!c.ok && <span className="text-muted"> — {c.hint}</span>}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              {s.missingKeywords?.length > 0 && (
                <Card className="p-6">
                  <h3 className="font-semibold mb-3">Missing keywords</h3>
                  <div className="flex flex-wrap gap-1.5">{s.missingKeywords.map((k) => <Badge key={k} tone="amber">{k}</Badge>)}</div>
                </Card>
              )}

              {s.bulletRewrites?.length > 0 && (
                <Card className="p-6">
                  <h3 className="font-semibold mb-3">Bullet rewrites</h3>
                  <ul className="space-y-2 text-sm text-muted">{s.bulletRewrites.map((b, i) => <li key={i}>{b}</li>)}</ul>
                </Card>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </Page>
  );
}
