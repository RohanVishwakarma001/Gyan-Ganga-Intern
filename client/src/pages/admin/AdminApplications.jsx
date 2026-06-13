import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { FileText, Check, X } from 'lucide-react';
import { Card, Button, Badge, Modal, Field, Textarea, PageLoader, EmptyState, statusTone } from '../../components/ui.jsx';
import { api, apiError } from '../../lib/api.js';

const FILTERS = ['', 'applied', 'under_review', 'approved', 'rejected'];
const label = (s) => (s ? s.replace('_', ' ') : 'all');

export default function AdminApplications() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState('');
  const [reject, setReject] = useState(null); // application being rejected
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'applications', filter],
    queryFn: async () => (await api.get(`/admin/applications${filter ? `?status=${filter}` : ''}`)).data,
  });

  const decide = async (id, decision, adminNote) => {
    setBusy(id);
    try {
      await api.patch(`/admin/applications/${id}`, { decision, adminNote });
      toast.success(`Application ${decision}`);
      setReject(null); setNote('');
      qc.invalidateQueries({ queryKey: ['admin', 'applications'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    } catch (err) {
      toast.error(apiError(err, 'Decision failed'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <h2 className="font-display text-xl font-bold mb-4">Application inbox</h2>
      <div className="flex flex-wrap gap-2 mb-5">
        {FILTERS.map((f) => (
          <button key={f || 'all'} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium capitalize transition ${filter === f ? 'bg-brand-600 text-white' : 'surface border'}`}
            style={filter === f ? {} : { borderColor: 'var(--border)' }}>
            {label(f)}
          </button>
        ))}
      </div>

      {isLoading ? <PageLoader /> : (data?.applications || []).length === 0 ? (
        <EmptyState icon={FileText} title="No applications">Nothing matches this filter.</EmptyState>
      ) : (
        <div className="space-y-3">
          {data.applications.map((a) => (
            <Card key={a.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold">{a.user.name}</h3>
                    <Badge tone="brand">{a.enrolment?.durationMonths}-mo</Badge>
                    <Badge tone={statusTone[a.status]}>{label(a.status)}</Badge>
                  </div>
                  <p className="text-sm text-muted">{a.user.email}</p>
                  <p className="text-sm mt-1">Applied to <b>{a.project.title}</b> · {new Date(a.createdAt).toLocaleDateString()}</p>
                  {a.details?.why && <p className="text-sm text-muted mt-1 line-clamp-2">"{a.details.why}"</p>}
                  {a.adminNote && <p className="text-xs text-amber-600 mt-1">Note: {a.adminNote}</p>}
                </div>
                <div className="flex flex-col gap-2 shrink-0">
                  <Button as="a" href={a.resumeUrl} target="_blank" rel="noreferrer" size="sm" variant="secondary"><FileText size={14} /> Resume</Button>
                  {['applied', 'under_review'].includes(a.status) && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="success" loading={busy === a.id} onClick={() => decide(a.id, 'approved')}><Check size={14} /></Button>
                      <Button size="sm" variant="danger" onClick={() => { setReject(a); setNote(''); }}><X size={14} /></Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!reject} onClose={() => setReject(null)} title="Reject application">
        <p className="text-sm text-muted mb-3">An optional reason makes the decision auditable and powers a kinder rejection email.</p>
        <Field label="Reason / internal note (optional)">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. We're looking for more experience with React for this one." />
        </Field>
        <div className="flex gap-2">
          <Button variant="danger" className="flex-1" loading={busy === reject?.id} onClick={() => decide(reject.id, 'rejected', note)}>Confirm rejection</Button>
          <Button variant="ghost" onClick={() => setReject(null)}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}
