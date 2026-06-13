import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import Page from '../components/Page.jsx';
import { Card, Button, Field, Input } from '../components/ui.jsx';
import { useAuth } from '../store/auth.js';
import { apiError } from '../lib/api.js';

export default function Login() {
  const { login, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      const dest = location.state?.from || (isAdmin() ? '/admin' : '/dashboard');
      navigate(dest, { replace: true });
    } catch (err) {
      toast.error(apiError(err, 'Login failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page className="container-app py-16 flex justify-center">
      <Card className="p-8 w-full max-w-md">
        <h1 className="font-display text-2xl font-bold">Welcome back</h1>
        <p className="text-muted text-sm mt-1">Log in to continue your internship journey.</p>
        <form onSubmit={submit} className="mt-6">
          <Field label="Email">
            <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
          </Field>
          <Field label="Password">
            <Input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
          </Field>
          <Button type="submit" loading={loading} className="w-full">Log in</Button>
        </form>
        <p className="text-sm text-muted mt-5 text-center">
          New here? <Link to="/register" className="link">Create an account</Link>
        </p>
        <div className="mt-4 text-xs text-muted text-center border-t pt-4" style={{ borderColor: 'var(--border)' }}>
          Demo admin: <code>admin@gyanganga.dev</code> / <code>Admin@12345</code>
        </div>
      </Card>
    </Page>
  );
}
