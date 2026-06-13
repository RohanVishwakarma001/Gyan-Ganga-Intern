import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Layers, Users, Lock } from 'lucide-react';
import Page from '../components/Page.jsx';
import { Card, Badge, PageLoader, EmptyState, Button } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../store/auth.js';

const diffTone = { Beginner: 'green', Intermediate: 'amber', Advanced: 'red' };

export default function Projects() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => (await api.get('/projects')).data,
  });

  if (isLoading) return <PageLoader />;
  const projects = data?.projects || [];

  return (
    <Page className="container-app py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold">Project catalogue</h1>
          <p className="text-muted mt-2">Admin-curated, real-world projects. Apply within your plan quota.</p>
        </div>
        {data?.tier && <Badge tone="brand">Your tier: {data.tier}-month</Badge>}
      </div>

      {projects.length === 0 ? (
        <EmptyState icon={Layers} title="No projects published yet">Check back soon — new projects are added regularly.</EmptyState>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
          {projects.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Card hover className="overflow-hidden h-full flex flex-col">
                <div className="h-36 bg-gradient-to-br from-brand-500 to-accent-500 relative">
                  {p.coverUrl && <img src={p.coverUrl} alt="" className="w-full h-full object-cover" />}
                  <Badge tone={diffTone[p.difficulty] || 'slate'} className="absolute top-3 left-3">{p.difficulty}</Badge>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <h3 className="font-display font-bold text-lg">{p.title}</h3>
                  <p className="text-sm text-muted mt-1 line-clamp-2 flex-1">{p.summary}</p>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {p.techStack.slice(0, 4).map((t) => <Badge key={t} tone="slate">{t}</Badge>)}
                  </div>
                  <div className="flex items-center justify-between mt-4 text-xs text-muted">
                    <span className="flex items-center gap-1"><Users size={14} /> {p.seatsLeft} seats left</span>
                    <span>Tiers: {p.eligibleTiers.join(' / ')} mo</span>
                  </div>
                  <Button as={Link} to={`/projects/${p.id}`} variant="secondary" size="sm" className="mt-4 w-full">
                    {p.alreadyApplied ? 'View — Applied ✓' : user && !p.eligibleForTier && data?.tier ? <><Lock size={14} /> Not in your tier</> : 'View & apply'}
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </Page>
  );
}
