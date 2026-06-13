import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Mail } from 'lucide-react';
import Page from '../components/Page.jsx';
import { Card, Button, Spinner } from '../components/ui.jsx';
import { api, apiError } from '../lib/api.js';
import { useAuth } from '../store/auth.js';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const email = params.get('email');
  const [state, setState] = useState(token ? 'loading' : 'idle');
  const [message, setMessage] = useState('');
  const refreshUser = useAuth((s) => s.refreshUser);
  const user = useAuth((s) => s.user);

  useEffect(() => {
    if (!token || !email) return;
    (async () => {
      try {
        await api.post('/auth/verify-email', { token, email });
        setState('success');
        if (user) refreshUser().catch(() => {});
      } catch (err) {
        setState('error');
        setMessage(apiError(err, 'Verification failed'));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, email]);

  const resend = async () => {
    try {
      await api.post('/auth/resend-verification');
      setMessage('Verification email sent — check your inbox.');
    } catch (err) {
      setMessage(apiError(err));
    }
  };

  return (
    <Page className="container-app py-20 flex justify-center">
      <Card className="p-10 w-full max-w-md text-center">
        {state === 'loading' && (<><Spinner className="w-8 h-8 mx-auto" /><p className="mt-4 text-muted">Verifying your email…</p></>)}
        {state === 'success' && (
          <>
            <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
            <h1 className="font-display text-2xl font-bold mt-4">Email verified!</h1>
            <p className="text-muted mt-2">Your account is fully activated.</p>
            <Button as={Link} to="/plans" className="mt-6">Choose a plan</Button>
          </>
        )}
        {state === 'error' && (
          <>
            <XCircle className="w-14 h-14 text-red-500 mx-auto" />
            <h1 className="font-display text-2xl font-bold mt-4">Verification failed</h1>
            <p className="text-muted mt-2">{message}</p>
            {user && <Button onClick={resend} variant="secondary" className="mt-6">Resend verification email</Button>}
          </>
        )}
        {state === 'idle' && (
          <>
            <Mail className="w-14 h-14 text-brand-500 mx-auto" />
            <h1 className="font-display text-2xl font-bold mt-4">Check your email</h1>
            <p className="text-muted mt-2">
              We sent you a verification link. In dev mode, open the link printed in the API console
              (or saved under <code>server/storage/mail</code>).
            </p>
            {user && <Button onClick={resend} variant="secondary" className="mt-6">Resend verification email</Button>}
            {message && <p className="text-sm text-emerald-600 mt-3">{message}</p>}
          </>
        )}
      </Card>
    </Page>
  );
}
