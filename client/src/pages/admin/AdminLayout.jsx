import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, Inbox, Users } from 'lucide-react';
import Page from '../../components/Page.jsx';

const items = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/projects', label: 'Projects', icon: FolderKanban },
  { to: '/admin/applications', label: 'Applications', icon: Inbox },
  { to: '/admin/users', label: 'Users & Payments', icon: Users },
];

export default function AdminLayout() {
  return (
    <Page className="container-app py-8">
      <div className="flex items-center gap-2 mb-6">
        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">ADMIN</span>
        <h1 className="font-display text-2xl font-bold">Operational cockpit</h1>
      </div>
      <div className="grid lg:grid-cols-[220px_1fr] gap-6">
        <aside className="lg:sticky lg:top-20 h-fit">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto">
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                    isActive ? 'bg-brand-600 text-white' : 'hover:bg-black/5 dark:hover:bg-white/10'
                  }`
                }>
                <i.icon size={16} /> {i.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <section><Outlet /></section>
      </div>
    </Page>
  );
}
