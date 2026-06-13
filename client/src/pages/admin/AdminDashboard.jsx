import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Users, IndianRupee, Clock, GraduationCap, FolderCheck, TrendingUp } from 'lucide-react';
import { Card, PageLoader } from '../../components/ui.jsx';
import { api } from '../../lib/api.js';

const COLORS = { applied: '#3b82f6', under_review: '#f59e0b', approved: '#10b981', rejected: '#ef4444' };

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: async () => (await api.get('/admin/dashboard')).data });
  if (isLoading) return <PageLoader />;
  const k = data.kpis;

  const cards = [
    { icon: Users, label: 'Enrolments', value: k.enrolments, tone: 'text-brand-600' },
    { icon: IndianRupee, label: 'Revenue', value: `₹${k.revenue.toLocaleString('en-IN')}`, tone: 'text-emerald-600' },
    { icon: Clock, label: 'Pending applications', value: k.pendingApplications, tone: 'text-amber-600' },
    { icon: GraduationCap, label: 'Active interns', value: k.activeInterns, tone: 'text-blue-600' },
    { icon: FolderCheck, label: 'Published projects', value: k.publishedProjects, tone: 'text-brand-600' },
    { icon: TrendingUp, label: 'Conversion rate', value: `${k.conversionRate}%`, tone: 'text-emerald-600' },
  ];

  const chartData = (data.applicationsByStatus || []).map((s) => ({ name: s.status.replace('_', ' '), count: s.count, key: s.status }));

  return (
    <div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Card key={c.label} className="p-5 flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl grid place-items-center bg-black/5 dark:bg-white/10 ${c.tone}`}><c.icon size={22} /></div>
            <div>
              <p className="text-2xl font-display font-extrabold">{c.value}</p>
              <p className="text-xs text-muted">{c.label}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-6 mt-5">
        <h3 className="font-semibold mb-4">Applications by status</h3>
        {chartData.length === 0 ? <p className="text-muted text-sm">No applications yet.</p> : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData}>
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: 'none', background: '#1e293b', color: '#fff' }} />
              <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                {chartData.map((d) => <Cell key={d.key} fill={COLORS[d.key] || '#7c3aed'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </Card>
    </div>
  );
}
