import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'Try adjusting your filters or create a new entry to get started.',
  action,
}) => (
  <div className="glass-card flex flex-col items-center justify-center px-6 py-14 text-center">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-500">
      <Icon className="h-7 w-7" />
    </div>
    <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
    <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorState = ({
  title = 'Unable to load data',
  message = 'There was a problem connecting to the server.',
  onRetry,
}) => (
  <div className="glass-card flex flex-col items-center justify-center border-rose-500/20 px-6 py-12 text-center">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-500">
      <AlertCircle className="h-7 w-7" />
    </div>
    <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
    <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">{message}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} className="btn-secondary mt-5">
        <RefreshCw className="h-4 w-4" />
        Try Again
      </button>
    )}
  </div>
);
