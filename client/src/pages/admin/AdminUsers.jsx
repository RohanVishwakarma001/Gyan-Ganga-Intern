import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Award, BadgeCheck } from 'lucide-react';
import { Card, Button, Badge, Modal, Field, Input, PageLoader, EmptyState, statusTone } from '../../components/ui.jsx';
import { api, apiError } from '../../lib/api.js';

export default function AdminUsers() {
  const qc = useQueryClient();
  const [cert, setCert] = useState(null); // user to issue cert for
  const [form, setForm] = useState({ projectTitle: '', durationMonths: 1 });
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({ queryKey: ['admin', 'users'], queryFn: async () => (await api.get('/admin/users')).data });

  const issue = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/admin/documents', { userId: cert.id, type: 'certificate', projectTitle: form.projectTitle, durationMonths: form.durationMonths });
      toast.success('Certificate issued & emailed');
      setCert(null);
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    } catch (err) {
      toast.error(apiError(err, 'Could not issue certificate'));
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) return <PageLoader />;
  const users = data?.users || [];

  return (
    <div>
      <h2 className="font-display text-xl font-bold mb-4">Users & payments</h2>
      {users.length === 0 ? (
        <EmptyState title="No students yet">Students appear here once they register.</EmptyState>
      ) : (
        <div className="space-y-3">
          {users.map((u) => {
            const paid = u.enrolments.find((e) => e.status === 'paid');
            return (
              <Card key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{u.name}</h3>
                    {u.isVerified && <BadgeCheck size={16} className="text-emerald-500" />}
                  </div>
                  <p className="text-sm text-muted">{u.email}</p>
                  <p className="text-xs text-muted mt-1">{u._count.applications} applications · joined {new Date(u.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-3">
                  {paid ? (
                    <Badge tone="green">{paid.durationMonths}-mo · paid · ₹{(paid.price / 100).toLocaleString('en-IN')}</Badge>
                  ) : (
                    <Badge tone="slate">no active plan</Badge>
                  )}
                  <Button size="sm" variant="secondary" disabled={!paid} onClick={() => { setCert(u); setForm({ projectTitle: '', durationMonths: paid?.durationMonths || 1 }); }}>
                    <Award size={14} /> Certificate
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={!!cert} onClose={() => setCert(null)} title={`Issue certificate — ${cert?.name}`}>
        <form onSubmit={issue}>
          <Field label="Project title (optional)"><Input value={form.projectTitle} onChange={(e) => setForm({ ...form, projectTitle: e.target.value })} placeholder="e.g. AI Resume Analyzer" /></Field>
          <Field label="Duration (months)"><Input type="number" min="1" max="3" value={form.durationMonths} onChange={(e) => setForm({ ...form, durationMonths: e.target.value })} /></Field>
          <Button type="submit" loading={busy} className="w-full">Issue & email certificate</Button>
        </form>
      </Modal>
    </div>
  );
}
