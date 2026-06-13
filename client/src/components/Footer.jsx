import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t mt-20" style={{ borderColor: 'var(--border)' }}>
      <div className="container-app py-10 grid sm:grid-cols-3 gap-8 text-sm">
        <div>
          <div className="flex items-center gap-2 font-display font-extrabold">
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-600 to-accent-500 grid place-items-center text-white text-xs">GG</span>
            <span className="gradient-text">GYAN GANGA</span>
          </div>
          <p className="text-muted mt-3 max-w-xs">
            Practical, project-based internships with verifiable experience and a polished professional profile.
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-2">Platform</h4>
          <ul className="space-y-1 text-muted">
            <li><Link to="/plans" className="hover:text-brand-600">Plans</Link></li>
            <li><Link to="/projects" className="hover:text-brand-600">Projects</Link></li>
            <li><Link to="/tools/resume" className="hover:text-brand-600">Resume Optimizer</Link></li>
            <li><Link to="/tools/linkedin" className="hover:text-brand-600">LinkedIn Optimizer</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-2">Trust</h4>
          <ul className="space-y-1 text-muted">
            <li>Secure Razorpay payments</li>
            <li>Verifiable certificates</li>
            <li>Privacy-first data handling</li>
          </ul>
        </div>
      </div>
      <div className="border-t py-4 text-center text-xs text-muted" style={{ borderColor: 'var(--border)' }}>
        © {new Date().getFullYear()} GYAN GANGA. Built from the technical blueprint.
      </div>
    </footer>
  );
}
