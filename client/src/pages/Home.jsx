import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, CreditCard, FileCheck2, Sparkles, ShieldCheck, GraduationCap, Briefcase } from 'lucide-react';
import Page from '../components/Page.jsx';
import { Button, Card } from '../components/ui.jsx';

const stats = [
  { n: '3', l: 'Internship tiers' },
  { n: '2', l: 'Core roles' },
  { n: '5', l: 'Automated emails' },
  { n: '100%', l: 'Responsive UI' },
];

const journey = [
  { icon: GraduationCap, t: 'Register & verify', d: 'Create an account and confirm your email.' },
  { icon: CreditCard, t: 'Pick a plan & pay', d: 'Choose 1/2/3 months; pay securely via Razorpay.' },
  { icon: FileCheck2, t: 'Get your offer letter', d: 'A branded offer letter, emailed instantly.' },
  { icon: Briefcase, t: 'Apply to projects', d: 'Browse the catalogue and apply within your quota.' },
];

const features = [
  { icon: ShieldCheck, t: 'Verified payments', d: 'Server-side signature checks, idempotent orders and webhooks — your seat is confirmed only after verified payment.' },
  { icon: Sparkles, t: 'AI career tools', d: 'Resume Optimizer with an ATS score and keyword gaps, plus a LinkedIn Optimizer to sharpen your profile.' },
  { icon: FileCheck2, t: 'Verifiable certificates', d: 'Earn a completion certificate with a public verify link recruiters can trust.' },
];

export default function Home() {
  return (
    <Page>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-brand-400/30 rounded-full blur-3xl animate-float" />
          <div className="absolute top-20 right-0 w-96 h-96 bg-accent-500/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
        </div>
        <div className="container-app py-20 sm:py-28 text-center">
          <motion.span
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300"
          >
            <Sparkles size={14} /> Paid, project-based internships — done right
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            className="font-display text-4xl sm:text-6xl font-extrabold mt-5 leading-tight"
          >
            Real experience.<br /><span className="gradient-text">Verifiable proof.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}
            className="text-muted text-lg mt-5 max-w-2xl mx-auto"
          >
            Enrol in a tiered internship, work on admin-curated projects, and walk away with a polished
            resume, an optimized LinkedIn, and a certificate you can prove.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            className="flex flex-wrap items-center justify-center gap-3 mt-8"
          >
            <Button as={Link} to="/plans" size="lg">Choose your plan <ArrowRight size={18} /></Button>
            <Button as={Link} to="/projects" variant="secondary" size="lg">Browse projects</Button>
          </motion.div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-16 max-w-3xl mx-auto">
            {stats.map((s) => (
              <Card key={s.l} className="p-5">
                <div className="text-3xl font-display font-extrabold gradient-text">{s.n}</div>
                <div className="text-xs text-muted mt-1">{s.l}</div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Journey */}
      <section className="container-app py-16">
        <h2 className="font-display text-3xl font-bold text-center">From sign-up to certificate</h2>
        <p className="text-muted text-center mt-2">A single, frictionless flow — every milestone emailed automatically.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-10">
          {journey.map((j, i) => (
            <motion.div key={j.t} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
              <Card hover className="p-6 h-full">
                <div className="w-11 h-11 rounded-xl bg-brand-100 dark:bg-brand-900/40 grid place-items-center text-brand-600 mb-4">
                  <j.icon size={22} />
                </div>
                <div className="text-xs font-bold text-brand-500">STEP {i + 1}</div>
                <h3 className="font-semibold mt-1">{j.t}</h3>
                <p className="text-sm text-muted mt-1">{j.d}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="container-app py-16">
        <div className="grid lg:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <motion.div key={f.t} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
              <Card className="p-7 h-full">
                <f.icon className="text-brand-600 mb-4" size={28} />
                <h3 className="font-display text-xl font-bold">{f.t}</h3>
                <p className="text-muted mt-2">{f.d}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-app py-12">
        <Card className="p-10 text-center bg-gradient-to-br from-brand-600 to-accent-500 text-white border-0">
          <h2 className="font-display text-3xl font-bold">Ready to start your internship?</h2>
          <p className="mt-2 text-white/90">Pick a plan, get your offer letter in minutes, and start building.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button as={Link} to="/register" size="lg" className="bg-white text-brand-700 hover:bg-white/90">Get started free</Button>
            <Button as={Link} to="/plans" size="lg" variant="ghost" className="text-white border border-white/40">See pricing</Button>
          </div>
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 mt-6 text-sm text-white/90">
            <li className="flex items-center gap-1"><CheckCircle2 size={16} /> Offer letter on payment</li>
            <li className="flex items-center gap-1"><CheckCircle2 size={16} /> Quota-aware applications</li>
            <li className="flex items-center gap-1"><CheckCircle2 size={16} /> Verifiable certificate</li>
          </ul>
        </Card>
      </section>
    </Page>
  );
}
