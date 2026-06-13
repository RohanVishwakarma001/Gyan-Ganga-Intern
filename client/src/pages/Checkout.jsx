import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { ShieldCheck, CheckCircle2, Download, Lock } from 'lucide-react';
import Page from '../components/Page.jsx';
import { Card, Button, Badge, PageLoader, Stepper } from '../components/ui.jsx';
import { api, apiError } from '../lib/api.js';
import { payForEnrolment } from '../lib/payment.js';
import { useAuth } from '../store/auth.js';

const inr = (paise) => `₹${(paise / 100).toLocaleString('en-IN')}`;

export default function Checkout() {
  const { enrolmentId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState(null); // { offer }

  const { data, isLoading } = useQuery({
    queryKey: ['enrolments', 'me'],
    queryFn: async () => (await api.get('/enrolments/me')).data,
  });

  if (isLoading) return <PageLoader />;
  const enrolment = data?.enrolments.find((e) => e.id === enrolmentId);
  if (!enrolment) return <Page className="container-app py-20 text-center">Enrolment not found. <Link to="/plans" className="link">Pick a plan</Link></Page>;

  const alreadyPaid = enrolment.status === 'paid';

  const pay = async () => {
    setPaying(true);
    try {
      const result = await payForEnrolment(enrolmentId, user);
      setDone(result);
      toast.success('Payment verified — offer letter generated!');
    } catch (err) {
      toast.error(apiError(err, 'Payment failed'));
    } finally {
      setPaying(false);
    }
  };

  if (done || alreadyPaid) {
    const offerUrl = done?.offer?.fileUrl;
    return (
      <Page className="container-app py-16 flex justify-center">
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <Card className="p-10 max-w-md text-center">
            <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
            <h1 className="font-display text-2xl font-bold mt-4">You're enrolled! 🎉</h1>
            <p className="text-muted mt-2">Your {enrolment.plan?.name} seat is confirmed and your offer letter is ready.</p>
            <div className="flex flex-col gap-2 mt-6">
              {offerUrl && (
                <Button as="a" href={offerUrl} target="_blank" rel="noreferrer"><Download size={16} /> Download offer letter</Button>
              )}
              <Button as={Link} to="/projects" variant="secondary">Browse projects</Button>
              <Button as={Link} to="/dashboard" variant="ghost">Go to dashboard</Button>
            </div>
          </Card>
        </motion.div>
      </Page>
    );
  }

  return (
    <Page className="container-app py-16 max-w-3xl mx-auto">
      <Stepper steps={['Plan', 'Payment', 'Offer letter']} current={1} />
      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <Card className="p-7">
          <h2 className="font-display text-xl font-bold">Order summary</h2>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted">Plan</span><span className="font-medium">{enrolment.plan?.name}</span></div>
            <div className="flex justify-between"><span className="text-muted">Duration</span><span className="font-medium">{enrolment.durationMonths} months</span></div>
            <div className="flex justify-between"><span className="text-muted">Project quota</span><Badge tone="blue">{enrolment.applicationQuota}</Badge></div>
            <div className="border-t pt-3 flex justify-between text-lg font-bold" style={{ borderColor: 'var(--border)' }}>
              <span>Total</span><span>{inr(enrolment.price)}</span>
            </div>
          </div>
        </Card>

        <Card className="p-7">
          <h2 className="font-display text-xl font-bold flex items-center gap-2"><Lock size={18} /> Secure payment</h2>
          <p className="text-sm text-muted mt-2">
            Powered by Razorpay. The amount is set server-side and your payment is verified with a
            signature check before your seat is confirmed.
          </p>
          <div className="mt-4 p-3 rounded-xl bg-brand-50 dark:bg-brand-900/30 text-xs text-brand-700 dark:text-brand-300 flex items-start gap-2">
            <ShieldCheck size={16} className="mt-0.5 shrink-0" />
            Running in dev mode? No real card is charged — the mock checkout completes the verified flow instantly.
          </div>
          <Button className="w-full mt-6" loading={paying} onClick={pay}>
            Pay {inr(enrolment.price)}
          </Button>
        </Card>
      </div>
    </Page>
  );
}
