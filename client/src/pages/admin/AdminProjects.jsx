import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Pencil, Upload } from 'lucide-react';
import { Card, Button, Badge, Modal, Field, Input, Textarea, PageLoader, EmptyState, statusTone } from '../../components/ui.jsx';
import { api, apiError } from '../../lib/api.js';

const empty = { title: '', summary: '', description: '', difficulty: 'Intermediate', seats: 10, techStack: '', eligibleTiers: '1,2,3', status: 'published' };

export default function AdminProjects() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [cover, setCover] = useState(null);
  const [saving, setSaving] = useState(false);

  const { data, isLoading } = useQuery({ queryKey: ['admin', 'projects'], queryFn: async () => (await api.get('/admin/projects')).data });

  const openNew = () => { setEditing(null); setForm(empty); setCover(null); setOpen(true); };
  const openEdit = (p) => {
    setEditing(p.id);
    setForm({ title: p.title, summary: p.summary, description: p.description, difficulty: p.difficulty, seats: p.seats, techStack: p.techStack.join(', '), eligibleTiers: p.eligibleTiers.join(','), status: p.status });
    setCover(null); setOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (cover) fd.append('cover', cover);
      if (editing) await api.patch(`/admin/projects/${editing}`, fd);
      else await api.post('/admin/projects', fd);
      toast.success(editing ? 'Project updated' : 'Project created');
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['admin', 'projects'] });
    } catch (err) {
      toast.error(apiError(err, 'Save failed'));
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return <PageLoader />;
  const projects = data?.projects || [];

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-display text-xl font-bold">Projects</h2>
        <Button size="sm" onClick={openNew}><Plus size={16} /> New project</Button>
      </div>

      {projects.length === 0 ? (
        <EmptyState title="No projects yet">Create your first project to populate the catalogue.</EmptyState>
      ) : (
        <div className="space-y-3">
          {projects.map((p) => (
            <Card key={p.id} className="p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold truncate">{p.title}</h3>
                  <Badge tone={statusTone[p.status]}>{p.status}</Badge>
                </div>
                <p className="text-sm text-muted truncate">{p.summary}</p>
                <p className="text-xs text-muted mt-1">{p._count.applications} applications · {p.seats} seats · tiers {p.eligibleTiers.join('/')}</p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => openEdit(p)}><Pencil size={14} /></Button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit project' : 'New project'} size="lg">
        <form onSubmit={save}>
          <Field label="Title"><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Summary"><Input required value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
          <Field label="Description"><Textarea required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Difficulty">
              <select className="input" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
              </select>
            </Field>
            <Field label="Seats"><Input type="number" min="1" value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tech stack (comma-separated)"><Input value={form.techStack} onChange={(e) => setForm({ ...form, techStack: e.target.value })} placeholder="React, Node.js" /></Field>
            <Field label="Eligible tiers"><Input value={form.eligibleTiers} onChange={(e) => setForm({ ...form, eligibleTiers: e.target.value })} placeholder="1,2,3" /></Field>
          </div>
          <Field label="Status">
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option>
            </select>
          </Field>
          <Field label="Cover image (optional)">
            <label className="flex items-center gap-2 input cursor-pointer">
              <Upload size={16} className="text-brand-500" />
              <span className="text-sm truncate">{cover ? cover.name : 'Choose an image…'}</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setCover(e.target.files?.[0] || null)} />
            </label>
          </Field>
          <Button type="submit" loading={saving} className="w-full">{editing ? 'Save changes' : 'Create project'}</Button>
        </form>
      </Modal>
    </div>
  );
}
