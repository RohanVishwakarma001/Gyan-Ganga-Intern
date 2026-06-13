import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowLeft, Users, Upload, Lock } from 'lucide-react';
import Page from '../components/Page.jsx';
import { Card, Badge, Button, Modal, Field, Input, Textarea, PageLoader } from '../components/ui.jsx';
import { api, apiError } from '../lib/api.js';
import { useAuth } from '../store/auth.js';

const diffTone = { Beginner: 'green', Intermediate: 'amber', Advanced: 'red' };

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ why: '', portfolio: '' });
  const [resume, setResume] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: async () => (await api.get(`/projects/${id}`)).data,
  });
  const { data: active } = useQuery({
    queryKey: ['enrolments', 'active'],
    queryFn: async () => (await api.get('/enrolments/active')).data,
    enabled: !!user,
  });

  if (isLoading) return <PageLoader />;
  const p = data?.project;
  if (!p) return <Page className="container-app py-20 text-center">Project not found.</Page>;

  const hasPaidPlan = !!active?.enrolment;
  const eligibleTier = hasPaidPlan && p.eligibleTiers.includes(active.enrolment.durationMonths);
  const quotaLeft = active?.quotaRemaining ?? 0;

  const startApply = () => {
    if (!user) return navigate('/login', { state: { from: `/projects/${id}` } });
    if (!hasPaidPlan) { toast.error('Choose and pay for a plan first'); return navigate('/plans'); }
    if (!eligibleTier) return toast.error('This project is not eligible for your tier');
    if (quotaLeft <= 0) return toast.error('You have reached your application quota');
    setOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!resume) return toast.error('Please attach your resume (PDF/DOC)');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('projectId', id);
      fd.append('details', JSON.stringify(form));
      fd.append('resume', resume);
      await api.post('/applications', fd);
      toast.success('Application submitted! Check your email for confirmation.');
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['enrolments', 'active'] });
      navigate('/dashboard');
    } catch (err) {
      toast.error(apiError(err, 'Could not submit application'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Page className="container-app py-12 max-w-4xl mx-auto">
      <Link to="/projects" className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand-600 mb-4"><ArrowLeft size={16} /> Back to catalogue</Link>
      <Card className="overflow-hidden">
        <div className="h-52 bg-gradient-to-br from-brand-500 to-accent-500 relative">
          {p.coverUrl && <img src={p.coverUrl} alt="" className="w-full h-full object-cover" />}
          <Badge tone={diffTone[p.difficulty] || 'slate'} className="absolute top-4 left-4">{p.difficulty}</Badge>
        </div>
        <div className="p-7">
          <h1 className="font-display text-3xl font-bold">{p.title}</h1>
          <p className="text-muted mt-2">{p.summary}</p>
          <div className="flex flex-wrap gap-1.5 mt-4">
            {p.techStack.map((t) => <Badge key={t} tone="brand">{t}</Badge>)}
          </div>
          <div className="flex flex-wrap gap-6 mt-5 text-sm text-muted">
            <span className="flex items-center gap-1"><Users size={15} /> {p.seatsLeft} of {p.seats} seats left</span>
            <span>Eligible tiers: {p.eligibleTiers.join(' / ')} months</span>
          </div>
          <div className="prose dark:prose-invert max-w-none mt-6 text-sm whitespace-pre-line">{p.description}</div>

          <div className="mt-7 flex items-center gap-3">
            <Button onClick={startApply} disabled={user && hasPaidPlan && !eligibleTier}>
              {user && hasPaidPlan && !eligibleTier ? <><Lock size={16} /> Not in your tier</> : 'Apply to this project'}
            </Button>
            {hasPaidPlan && <span className="text-sm text-muted">{quotaLeft} application{quotaLeft !== 1 ? 's' : ''} left in your quota</span>}
          </div>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={`Apply — ${p.title}`}>
        <form onSubmit={submit}>
          <Field label="Why are you a good fit?">
            <Textarea required value={form.why} onChange={(e) => setForm({ ...form, why: e.target.value })} placeholder="Tell us about relevant experience and motivation…" />
          </Field>
          <Field label="Portfolio / GitHub (optional)">
            <Input value={form.portfolio} onChange={(e) => setForm({ ...form, portfolio: e.target.value })} placeholder="https://github.com/you" />
          </Field>
          <Field label="Resume (PDF or Word, ≤ 5 MB)">
            <label className="flex items-center gap-2 input cursor-pointer">
              <Upload size={16} className="text-brand-500" />
              <span className="text-sm truncate">{resume ? resume.name : 'Choose a file…'}</span>
              <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(e) => setResume(e.target.files?.[0] || null)} />
            </label>
          </Field>
          <Button type="submit" loading={submitting} className="w-full mt-2">Submit application</Button>
        </form>
      </Modal>
    </Page>
  );
}
