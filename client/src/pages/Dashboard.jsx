import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { FileText, Award, Briefcase, AlertTriangle, Download, Sparkles, Linkedin } from 'lucide-react';
import Page from '../components/Page.jsx';
import { Card, Badge, Button, PageLoader, EmptyState, statusTone } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../store/auth.js';

const label = (s) => s.replace('_', ' ');

export default function Dashboard() {
  const { user } = useAuth();

  const active = useQuery({ queryKey: ['enrolments', 'active'], queryFn: async () => (await api.get('/enrolments/active')).data });
  const apps = useQuery({ queryKey: ['applications', 'me'], queryFn: async () => (await api.get('/applications/me')).data });
  const docs = useQuery({ queryKey: ['documents', 'me'], queryFn: async () => (await api.get('/documents/me')).data });

  if (active.isLoading) return <PageLoader />;
  const enrolment = active.data?.enrolment;

  return (
    <Page className="container-app py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Hi, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="text-muted">Track your enrolment, applications and documents.</p>
        </div>
        <div className="flex gap-2">
          <Button as={Link} to="/tools/resume" variant="secondary" size="sm"><Sparkles size={15} /> Resume</Button>
          <Button as={Link} to="/tools/linkedin" variant="secondary" size="sm"><Linkedin size={15} /> LinkedIn</Button>
        </div>
      </div>

      {!user?.isVerified && (
        <Card className="p-4 mt-6 flex items-center gap-3 border-amber-300 bg-amber-50 dark:bg-amber-900/20">
          <AlertTriangle className="text-amber-500 shrink-0" size={20} />
          <p className="text-sm flex-1">Your email isn't verified yet. Some actions are locked until you verify.</p>
          <Button as={Link} to="/verify-email" size="sm" variant="secondary">Verify now</Button>
        </Card>
      )}

      {/* Enrolment / quota */}
      <div className="grid md:grid-cols-3 gap-5 mt-6">
        <Card className="p-6 md:col-span-1">
          <h3 className="font-semibold text-sm text-muted">Active plan</h3>
          {enrolment ? (
            <>
              <p className="font-display text-2xl font-bold mt-1">{enrolment.plan?.name}</p>
              <div className="mt-4">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted">Application quota</span>
                  <span className="font-medium">{active.data.quotaUsed} / {enrolment.applicationQuota}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <motion.div className="h-full bg-gradient-to-r from-brand-600 to-accent-500"
                    initial={{ width: 0 }} animate={{ width: `${(active.data.quotaUsed / enrolment.applicationQuota) * 100}%` }} />
                </div>
                <p className="text-xs text-muted mt-2">{active.data.quotaRemaining} application{active.data.quotaRemaining !== 1 ? 's' : ''} remaining</p>
              </div>
            </>
          ) : (
            <>
              <p className="text-muted text-sm mt-2">No active plan yet.</p>
              <Button as={Link} to="/plans" size="sm" className="mt-4">Choose a plan</Button>
            </>
          )}
        </Card>

        {/* Applications */}
        <Card className="p-6 md:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2"><Briefcase size={18} /> My applications</h3>
            <Button as={Link} to="/projects" size="sm" variant="ghost">Browse projects</Button>
          </div>
          {apps.isLoading ? <PageLoader /> : (apps.data?.applications || []).length === 0 ? (
            <EmptyState icon={Briefcase} title="No applications yet">Apply to a project to see it tracked here.</EmptyState>
          ) : (
            <div className="mt-4 divide-y" style={{ borderColor: 'var(--border)' }}>
              {apps.data.applications.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{a.project?.title}</p>
                    <p className="text-xs text-muted">Applied {new Date(a.createdAt).toLocaleDateString()}</p>
                  </div>
                  <Badge tone={statusTone[a.status]}>{label(a.status)}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Documents */}
      <Card className="p-6 mt-5">
        <h3 className="font-semibold flex items-center gap-2"><FileText size={18} /> My documents</h3>
        {docs.isLoading ? <PageLoader /> : (docs.data?.documents || []).length === 0 ? (
          <EmptyState icon={Award} title="No documents yet">Your offer letter appears here after payment; your certificate after completion.</EmptyState>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3 mt-4">
            {docs.data.documents.map((d) => (
              <div key={d.id} className="flex items-center justify-between p-4 rounded-xl border" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center gap-3">
                  {d.type === 'offer' ? <FileText className="text-brand-500" /> : <Award className="text-amber-500" />}
                  <div>
                    <p className="font-medium capitalize">{d.type === 'offer' ? 'Offer letter' : 'Certificate'}</p>
                    <p className="text-xs text-muted">{new Date(d.issuedAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <Button as="a" href={d.fileUrl} target="_blank" rel="noreferrer" size="sm" variant="secondary"><Download size={14} /></Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </Page>
  );
}
