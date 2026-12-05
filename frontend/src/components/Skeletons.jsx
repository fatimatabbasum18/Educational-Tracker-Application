export const CardGridSkeleton = ({ count = 6 }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="glass-card animate-pulse p-5">
        <div className="flex items-center justify-between">
          <div className="h-3 w-24 rounded bg-slate-200 dark:bg-white/10" />
          <div className="h-9 w-9 rounded-xl bg-slate-200 dark:bg-white/10" />
        </div>
        <div className="mt-4 h-7 w-28 rounded bg-slate-200 dark:bg-white/10" />
        <div className="mt-2 h-3 w-36 rounded bg-slate-200 dark:bg-white/10" />
      </div>
    ))}
  </div>
);

export const TableSkeleton = ({ rows = 6, cols = 5 }) => (
  <div className="glass-card overflow-hidden">
    <div className="divide-y divide-slate-200/70 dark:divide-white/10">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex animate-pulse items-center gap-4 px-5 py-4">
          {Array.from({ length: cols }).map((__, c) => (
            <div
              key={c}
              className={`h-4 rounded bg-slate-200 dark:bg-white/10 ${c === 0 ? 'w-40' : 'flex-1'}`}
            />
          ))}
        </div>
      ))}
    </div>
  </div>
);
