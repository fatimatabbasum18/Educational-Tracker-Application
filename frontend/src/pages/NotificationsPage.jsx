import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  UserPlus,
  DollarSign,
  AlertTriangle,
  Info,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { timeAgo } from '../utils/formatters';
import { TableSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorState } from '../components/StateViews';

const TYPE_META = {
  student: { icon: UserPlus, color: 'text-emerald-500 bg-emerald-500/15' },
  fee: { icon: DollarSign, color: 'text-violet-500 bg-violet-500/15' },
  attendance: { icon: AlertTriangle, color: 'text-amber-500 bg-amber-500/15' },
  system: { icon: Info, color: 'text-sky-500 bg-sky-500/15' },
};

const NotificationsPage = () => {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/notifications', {
        params: { limit: 60, unreadOnly },
      });
      setItems(data.data || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const toggleRead = async (item) => {
    try {
      await api.patch(`/notifications/${item._id}/read`, { isRead: !item.isRead });
      loadNotifications();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/mark-all-read');
      toast.success('All notifications marked as read.');
      loadNotifications();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const deleteNotification = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      toast.success('Notification removed.');
      loadNotifications();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Notifications & Activity Feed
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {unreadCount} unread alert{unreadCount === 1 ? '' : 's'} across admissions, fees, and
            attendance
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setUnreadOnly(false)}
            className={!unreadOnly ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
          >
            All Activity
          </button>
          <button
            type="button"
            onClick={() => setUnreadOnly(true)}
            className={unreadOnly ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
          >
            Unread ({unreadCount})
          </button>
          {unreadCount > 0 && (
            <button type="button" onClick={markAllRead} className="btn-secondary text-xs">
              <CheckCheck className="h-4 w-4 text-emerald-500" />
              Mark All Read
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadNotifications} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications to display"
          description="New student registrations, fee payments, and attendance alerts appear here."
        />
      ) : (
        <div className="glass-card divide-y divide-slate-200/70 dark:divide-white/10">
          {items.map((item) => {
            const meta = TYPE_META[item.type] || TYPE_META.system;
            const Icon = meta.icon;
            return (
              <div
                key={item._id}
                className={`flex flex-col justify-between gap-3 p-4 transition sm:flex-row sm:items-center ${
                  !item.isRead ? 'bg-violet-500/[0.04]' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </p>
                      {!item.isRead && (
                        <span className="h-2 w-2 rounded-full bg-violet-500" title="Unread" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {item.message}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      By {item.actorName || 'System'} • {timeAgo(item.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => toggleRead(item)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {item.isRead ? 'Mark Unread' : 'Mark Read'}
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => deleteNotification(item._id)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500"
                      title="Delete notification"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
