const BADGE_VARIANTS = {
  Active: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/25',
  Present: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/25',
  Paid: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/25',
  Late: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/25',
  Partial: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/25',
  'On Leave': 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/25',
  Leave: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/25',
  Graduated: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/25',
  Admin: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/25',
  Teacher: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/25',
  Absent: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/25',
  Unpaid: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/25',
  Suspended: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/25',
  Inactive: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25',
};

const StatusBadge = ({ status }) => {
  const style =
    BADGE_VARIANTS[status] ||
    'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {status}
    </span>
  );
};

export default StatusBadge;
