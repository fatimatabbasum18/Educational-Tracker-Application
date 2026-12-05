import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, AlertTriangle, UserPlus, DollarSign, Info } from 'lucide-react';
import api from '../services/api';
import { timeAgo } from '../utils/formatters';

const TYPE_ICONS = {
  student: { icon: UserPlus, color: 'text-emerald-400 bg-emerald-500/15' },
  fee: { icon: DollarSign, color: 'text-violet-400 bg-violet-500/15' },
  attendance: { icon: AlertTriangle, color: 'text-amber-400 bg-amber-500/15' },
  system: { icon: Info, color: 'text-sky-400 bg-sky-500/15' },
};

const NotificationDropdown = () => {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const containerRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications?limit=8');
      setItems(data.data || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Keep quiet on background poll failure
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleRead = async (item) => {
    try {
      await api.patch(`/notifications/${item._id}/read`, { isRead: !item.isRead });
      await loadNotifications();
    } catch {
      // Ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/mark-all-read');
      await loadNotifications();
    } catch {
      // Ignore
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
          if (!open) loadNotifications();
        }}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-violet-400 hover:text-violet-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:text-violet-400"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-1 text-[10px] font-bold text-white shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-3 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#141529] sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-white/10">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Notifications</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-violet-600 hover:bg-violet-500/10 dark:text-violet-400"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-white/5">
            {items.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                You are all caught up.
              </div>
            ) : (
              items.map((item) => {
                const iconMeta = TYPE_ICONS[item.type] || TYPE_ICONS.system;
                const Icon = iconMeta.icon;
                return (
                  <div
                    key={item._id}
                    className={`flex items-start gap-3 px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-white/5 ${
                      !item.isRead ? 'bg-violet-500/[0.04]' : ''
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconMeta.color}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          {item.title}
                        </p>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {timeAgo(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                        {item.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleRead(item)}
                      title={item.isRead ? 'Mark unread' : 'Mark read'}
                      className={`mt-1 rounded-lg p-1 transition ${
                        item.isRead
                          ? 'text-slate-400 hover:text-slate-600'
                          : 'text-violet-500 hover:bg-violet-500/15'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-slate-200/80 py-2.5 text-center text-xs font-semibold text-violet-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-violet-400 dark:hover:bg-white/5"
          >
            View All Activity & Notifications
          </Link>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
