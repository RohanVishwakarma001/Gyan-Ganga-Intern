import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Menu, Moon, Sun, X, LogOut, LayoutDashboard, Shield } from 'lucide-react';
import { useAuth } from '../store/auth.js';
import { useTheme } from '../store/theme.js';
import { api } from '../lib/api.js';
import { Button, Badge } from './ui.jsx';

function Notifications() {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data,
    refetchInterval: 30000,
  });
  const unread = data?.unread || 0;

  const openPanel = async () => {
    setOpen((o) => !o);
    if (!open && unread) {
      await api.post('/notifications/read');
      qc.invalidateQueries({ queryKey: ['notifications'] });
    }
  };

  return (
    <div className="relative">
      <button onClick={openPanel} className="relative p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10">
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 grid place-items-center">
            {unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute right-0 mt-2 w-80 surface border rounded-xl shadow-glow z-50 overflow-hidden"
          >
            <div className="p-3 border-b font-semibold text-sm" style={{ borderColor: 'var(--border)' }}>
              Notifications
            </div>
            <div className="max-h-80 overflow-y-auto divide-y" style={{ borderColor: 'var(--border)' }}>
              {(data?.notifications || []).length === 0 && (
                <p className="p-4 text-sm text-muted">No notifications yet.</p>
              )}
              {(data?.notifications || []).map((n) => (
                <div key={n.id} className="p-3 text-sm">
                  <p>{n.message}</p>
                  <p className="text-xs text-muted mt-0.5">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(false);

  const navItems = [
    { to: '/plans', label: 'Plans' },
    { to: '/projects', label: 'Projects' },
    ...(user ? [{ to: '/tools/resume', label: 'Career Tools' }] : []),
  ];

  const onLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md border-b" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--surface) 80%, transparent)' }}>
      <nav className="container-app flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2 font-display font-extrabold text-lg">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-600 to-accent-500 grid place-items-center text-white text-sm">GG</span>
          <span className="gradient-text">GYAN GANGA</span>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {navItems.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition ${isActive ? 'text-brand-600' : 'hover:bg-black/5 dark:hover:bg-white/10'}`
              }
            >
              {i.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button onClick={toggle} className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10" aria-label="Toggle theme">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {user ? (
            <>
              <Notifications />
              {isAdmin() && (
                <Button as={Link} to="/admin" variant="ghost" size="sm" className="hidden sm:inline-flex">
                  <Shield size={16} /> Admin
                </Button>
              )}
              <Button as={Link} to="/dashboard" variant="secondary" size="sm" className="hidden sm:inline-flex">
                <LayoutDashboard size={16} /> Dashboard
              </Button>
              <Button onClick={onLogout} variant="ghost" size="sm" aria-label="Log out">
                <LogOut size={16} />
              </Button>
            </>
          ) : (
            <>
              <Button as={Link} to="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">Log in</Button>
              <Button as={Link} to="/register" size="sm">Get started</Button>
            </>
          )}

          <button className="md:hidden p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10" onClick={() => setMobile((m) => !m)}>
            {mobile ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobile && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="md:hidden overflow-hidden border-t" style={{ borderColor: 'var(--border)' }}>
            <div className="container-app py-3 flex flex-col gap-1">
              {navItems.map((i) => (
                <NavLink key={i.to} to={i.to} onClick={() => setMobile(false)} className="px-3 py-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10">
                  {i.label}
                </NavLink>
              ))}
              {user ? (
                <>
                  <NavLink to="/dashboard" onClick={() => setMobile(false)} className="px-3 py-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10">Dashboard</NavLink>
                  {isAdmin() && <NavLink to="/admin" onClick={() => setMobile(false)} className="px-3 py-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10">Admin</NavLink>}
                </>
              ) : (
                <>
                  <NavLink to="/login" onClick={() => setMobile(false)} className="px-3 py-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10">Log in</NavLink>
                  <NavLink to="/register" onClick={() => setMobile(false)} className="px-3 py-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10">Get started</NavLink>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
