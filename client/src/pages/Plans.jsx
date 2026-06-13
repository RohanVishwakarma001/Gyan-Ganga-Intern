import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Check, Star } from 'lucide-react';
import Page from '../components/Page.jsx';
import { Card, Button, Badge, PageLoader } from '../components/ui.jsx';
import { api, apiError } from '../lib/api.js';
import { useAuth } from '../store/auth.js';
import { useState } from 'react';

const inr = (paise) => `₹${(paise / 100).toLocaleString('en-IN')}`;

export default function Plans() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selecting, setSelecting] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['plans'],
    queryFn: async () => (await api.get('/plans')).data,
  });

  const choose = async (plan) => {
    if (!user) return navigate('/login', { state: { from: '/plans' } });
    if (!user.isVerified) {
      toast.error('Please verify your email first');
      return navigate('/verify-email');
    }
    setSelecting(plan.id);
    try {
      const { data } = await api.post('/enrolments', { planId: plan.id });
      navigate(`/checkout/${data.enrolment.id}`);
    } catch (err) {
      toast.error(apiError(err, 'Could not select plan'));
    } finally {
      setSelecting(null);
    }
  };

  if (isLoading) return <PageLoader />;

  return (
    <Page className="container-app py-16">
      <div className="text-center">
        <h1 className="font-display text-4xl font-bold">Choose your internship duration</h1>
        <p className="text-muted mt-3 max-w-xl mx-auto">
          Duration drives your project quota. Longer plans unlock more projects and deeper scope.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mt-12 max-w-5xl mx-auto">
        {data?.plans.map((plan, i) => (
          <motion.div key={plan.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <Card className={`p-7 h-full flex flex-col relative ${plan.popular ? 'ring-2 ring-brand-500 shadow-glow' : ''}`}>
              {plan.popular && (
                <Badge tone="brand" className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Star size={12} /> Popular
                </Badge>
              )}
              <h3 className="font-display text-xl font-bold">{plan.name}</h3>
              <div className="mt-3">
                <span className="text-4xl font-extrabold">{inr(plan.price)}</span>
                <span className="text-muted text-sm"> / {plan.durationMonths} mo</span>
              </div>
              <Badge tone="blue" className="mt-3 w-fit">
                Apply to {plan.applicationQuota} project{plan.applicationQuota > 1 ? 's' : ''}
              </Badge>
              <ul className="mt-5 space-y-2 flex-1">
                {plan.perks.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-sm">
                    <Check size={16} className="text-emerald-500 mt-0.5 shrink-0" /> {p}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-6 w-full"
                variant={plan.popular ? 'primary' : 'secondary'}
                loading={selecting === plan.id}
                onClick={() => choose(plan)}
              >
                Select {plan.durationMonths}-month plan
              </Button>
            </Card>
          </motion.div>
        ))}
      </div>

      <p className="text-center text-xs text-muted mt-10">
        Your seat is confirmed only after a verified payment. The 1/2/3 application limit is enforced on the server.
      </p>
    </Page>
  );
}
