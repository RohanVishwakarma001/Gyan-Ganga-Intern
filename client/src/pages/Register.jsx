import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Page from '../components/Page.jsx';
import { Card, Button, Field, Input } from '../components/ui.jsx';
import { useAuth } from '../store/auth.js';
import { apiError } from '../lib/api.js';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) return toast.error('Password must be at least 8 characters');
    setLoading(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password, phone: form.phone || undefined });
      toast.success('Account created — check your email to verify!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(apiError(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page className="container-app py-16 flex justify-center">
      <Card className="p-8 w-full max-w-md">
        <h1 className="font-display text-2xl font-bold">Create your account</h1>
        <p className="text-muted text-sm mt-1">Start your journey — it takes a minute.</p>
        <form onSubmit={submit} className="mt-6">
          <Field label="Full name">
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ada Lovelace" />
          </Field>
          <Field label="Email">
            <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
          </Field>
          <Field label="Phone (optional)">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
          </Field>
          <Field label="Password" hint="At least 8 characters.">
            <Input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
          </Field>
          <Button type="submit" loading={loading} className="w-full">Create account</Button>
        </form>
        <p className="text-sm text-muted mt-5 text-center">
          Already have an account? <Link to="/login" className="link">Log in</Link>
        </p>
      </Card>
    </Page>
  );
}
