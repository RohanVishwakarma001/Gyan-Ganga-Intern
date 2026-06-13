import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2 } from 'lucide-react';

/* ── Button ─────────────────────────────────────────────── */
const variants = {
  primary: 'bg-brand-600 hover:bg-brand-700 text-white shadow-soft',
  secondary: 'border surface hover:bg-brand-50 dark:hover:bg-white/5',
  ghost: 'hover:bg-brand-50 dark:hover:bg-white/5',
  danger: 'bg-red-600 hover:bg-red-700 text-white',
  success: 'bg-emerald-600 hover:bg-emerald-700 text-white',
};
const sizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-5 py-2.5 text-sm', lg: 'px-7 py-3 text-base' };

export function Button({ as: As = 'button', variant = 'primary', size = 'md', loading, className = '', children, ...props }) {
  return (
    <As
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={loading || props.disabled}
      style={{ borderColor: 'var(--border)' }}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </As>
  );
}

/* ── Card ───────────────────────────────────────────────── */
export function Card({ className = '', hover = false, children, ...props }) {
  return (
    <div
      className={`surface border rounded-2xl ${hover ? 'transition hover:shadow-glow hover:-translate-y-1' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

/* ── Badge ──────────────────────────────────────────────── */
const badgeTones = {
  brand: 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300',
  green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
};
export function Badge({ tone = 'slate', className = '', children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeTones[tone]} ${className}`}>
      {children}
    </span>
  );
}

export const statusTone = {
  applied: 'blue',
  under_review: 'amber',
  approved: 'green',
  rejected: 'red',
  paid: 'green',
  pending: 'amber',
  published: 'green',
  draft: 'slate',
  archived: 'slate',
};

/* ── Field / Input ──────────────────────────────────────── */
export function Field({ label, error, hint, children }) {
  return (
    <div className="mb-4">
      {label && <label className="label">{label}</label>}
      {children}
      {hint && !error && <p className="text-xs text-muted mt-1">{hint}</p>}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}
export const Input = (props) => <input className="input" {...props} />;
export const Textarea = (props) => <textarea className="input min-h-[120px] resize-y" {...props} />;

/* ── Spinner / Loading ──────────────────────────────────── */
export function Spinner({ className = '' }) {
  return <Loader2 className={`animate-spin text-brand-600 ${className}`} />;
}
export function PageLoader() {
  return (
    <div className="flex items-center justify-center py-24">
      <Spinner className="w-8 h-8" />
    </div>
  );
}

/* ── Modal ──────────────────────────────────────────────── */
export function Modal({ open, onClose, title, children, size = 'md' }) {
  const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={`surface border rounded-2xl shadow-glow w-full ${widths[size]} max-h-[90vh] overflow-y-auto`}
            initial={{ scale: 0.95, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: 'var(--border)' }}>
              <h3 className="font-display text-lg font-bold">{title}</h3>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10">
                <X size={18} />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ── Misc ───────────────────────────────────────────────── */
export function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="text-center py-16">
      {Icon && <Icon className="mx-auto mb-3 text-brand-400" size={40} />}
      <h3 className="font-semibold text-lg">{title}</h3>
      {children && <p className="text-muted mt-1 max-w-md mx-auto">{children}</p>}
    </div>
  );
}

export function Stepper({ steps, current }) {
  return (
    <ol className="flex flex-wrap items-center gap-2 text-sm">
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'active' : 'todo';
        return (
          <li key={s} className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full grid place-items-center text-xs font-bold ${
                state === 'done'
                  ? 'bg-emerald-500 text-white'
                  : state === 'active'
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-200 dark:bg-white/10 text-muted'
              }`}
            >
              {i + 1}
            </span>
            <span className={state === 'todo' ? 'text-muted' : 'font-medium'}>{s}</span>
            {i < steps.length - 1 && <span className="w-6 h-px bg-slate-300 dark:bg-white/10" />}
          </li>
        );
      })}
    </ol>
  );
}

export const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4 },
};
