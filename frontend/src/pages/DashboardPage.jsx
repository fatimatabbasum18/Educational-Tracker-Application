import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  GraduationCap,
  Users,
  BookOpen,
  DollarSign,
  AlertCircle,
  CalendarCheck,
  Plus,
  Calendar,
  MapPin,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate, timeAgo } from '../utils/formatters';
import { CardGridSkeleton } from '../components/Skeletons';
import { ErrorState } from '../components/StateViews';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

const KPI_CONFIG = [
  {
    key: 'totalStudents',
    label: 'Total Students',
    icon: GraduationCap,
    gradient: 'from-violet-600 to-indigo-600',
    getValue: (c) => c.totalStudents,
    getSub: (c) => `${c.activeStudents} currently active`,
  },
  {
    key: 'totalTeachers',
    label: 'Total Teachers',
    icon: Users,
    gradient: 'from-fuchsia-600 to-purple-600',
    getValue: (c) => c.totalTeachers,
    getSub: () => 'Academic faculty members',
  },
  {
    key: 'totalClasses',
    label: 'Total Classes',
    icon: BookOpen,
    gradient: 'from-indigo-600 to-cyan-600',
    getValue: (c) => c.totalClasses,
    getSub: () => 'Active sections & rooms',
  },
  {
    key: 'totalFeesCollected',
    label: 'Total Fees Collected',
    icon: DollarSign,
    gradient: 'from-emerald-600 to-teal-600',
    getValue: (c) => formatCurrency(c.totalFeesCollected),
    getSub: () => 'Verified tuition revenue',
  },
  {
    key: 'pendingFees',
    label: 'Pending Fees',
    icon: AlertCircle,
    gradient: 'from-amber-500 to-orange-600',
    getValue: (c) => formatCurrency(c.pendingFees),
    getSub: () => 'Outstanding balances',
  },
  {
    key: 'todayAttendance',
    label: "Today's Attendance",
    icon: CalendarCheck,
    gradient: 'from-sky-500 to-violet-600',
    getValue: (c) => `${c.todayAttendance?.percentage ?? 0}%`,
    getSub: (c) =>
      `${c.todayAttendance?.presentCount ?? 0} of ${c.todayAttendance?.markedCount ?? 0} marked`,
  },
];

const DashboardPage = () => {
  const { isAdmin, user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [eventModalOpen, setEventModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      title: '',
      eventDate: new Date().toISOString().slice(0, 10),
      category: 'Academic',
      location: 'Main Campus',
      description: '',
    },
  });

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard');
      setData(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const onCreateEvent = async (values) => {
    try {
      await api.post('/dashboard/events', values);
      toast.success('Event scheduled successfully.');
      setEventModalOpen(false);
      reset();
      fetchDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <CardGridSkeleton count={6} />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={fetchDashboard} />;
  }

  const cards = data?.cards || {};

  return (
    <div className="space-y-6">
      {/* Hero Greeting & Quick Actions */}
      <div className="glass-card relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-500">
              Academic Command Center
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
              Welcome back, {user?.name?.split(' ')[0]}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Real-time enrollment, attendance, and tuition performance synced with MongoDB.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {isAdmin && (
              <Link to="/students?action=add" className="btn-primary">
                <Plus className="h-4 w-4" />
                Add Student
              </Link>
            )}
            <Link to="/attendance" className="btn-secondary">
              <CalendarCheck className="h-4 w-4 text-violet-500" />
              Mark Attendance
            </Link>
            {isAdmin && (
              <Link to="/fees?action=add" className="btn-secondary">
                <DollarSign className="h-4 w-4 text-emerald-500" />
                Record Fee
              </Link>
            )}
            <Link to="/reports" className="btn-secondary">
              <ArrowUpRight className="h-4 w-4 text-indigo-500" />
              Export Reports
            </Link>
          </div>
        </div>
      </div>

      {/* 6 Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {KPI_CONFIG.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.key} className="glass-card-hover p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {item.label}
                  </p>
                  <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                    {item.getValue(cards)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {item.getSub(cards)}
                  </p>
                </div>
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${item.gradient} text-white shadow-lg`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Primary Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="glass-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Student Enrollment Trend
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                New student admissions over the last 6 months
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.enrollmentChart || []}>
                <defs>
                  <linearGradient id="enrollGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121324',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="students"
                  name="Enrollments"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#enrollGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Monthly Fee Revenue
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Collected vs pending fee balances (USD)
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.revenueChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                  contentStyle={{
                    backgroundColor: '#121324',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                />
                <Legend />
                <Bar dataKey="collected" name="Collected" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Attendance Analytics + Recent Registrations */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="glass-card p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Attendance Analytics (Last 7 Days)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily breakdown across Present, Late, Leave, and Absent records
              </p>
            </div>
            <Link
              to="/attendance"
              className="text-xs font-semibold text-violet-500 hover:text-violet-400"
            >
              Open Attendance →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.attendanceAnalytics || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121324',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                />
                <Legend />
                <Bar dataKey="Present" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Late" stackId="a" fill="#f59e0b" />
                <Bar dataKey="Leave" stackId="a" fill="#38bdf8" />
                <Bar dataKey="Absent" stackId="a" fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="glass-card flex flex-col p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Upcoming Events
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">School calendar milestones</p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setEventModalOpen(true)}
                className="rounded-lg bg-violet-500/15 px-2.5 py-1.5 text-xs font-semibold text-violet-600 transition hover:bg-violet-500/25 dark:text-violet-300"
              >
                + Add Event
              </button>
            )}
          </div>

          <div className="flex-1 space-y-3">
            {(data?.upcomingEvents || []).length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No upcoming events scheduled.
              </p>
            ) : (
              data.upcomingEvents.map((ev) => (
                <div
                  key={ev._id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-white/[0.03]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-violet-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-600 dark:text-violet-300">
                      {ev.category}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <Calendar className="h-3 w-3" />
                      {formatDate(ev.eventDate)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {ev.title}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <MapPin className="h-3.5 w-3.5" />
                    {ev.location}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Student Registrations & Recent Activities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Student Registrations
            </h3>
            <Link
              to="/students"
              className="text-xs font-semibold text-violet-500 hover:text-violet-400"
            >
              View all →
            </Link>
          </div>
          <div className="divide-y divide-slate-200/70 dark:divide-white/10">
            {(data?.recentStudents || []).length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No students registered yet.</p>
            ) : (
              data.recentStudents.map((stu) => (
                <div key={stu._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar src={stu.profileImage} name={stu.fullName} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {stu.fullName}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {stu.studentId} •{' '}
                        {stu.classId ? `${stu.classId.className} - ${stu.classId.section}` : 'Unassigned'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={stu.status} />
                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatDate(stu.admissionDate)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Activity Feed
            </h3>
            <Link
              to="/notifications"
              className="text-xs font-semibold text-violet-500 hover:text-violet-400"
            >
              Full feed →
            </Link>
          </div>
          <div className="space-y-3">
            {(data?.recentActivities || []).length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No recent activities.</p>
            ) : (
              data.recentActivities.map((act) => (
                <div
                  key={act._id}
                  className="flex items-start gap-3 rounded-xl bg-slate-50/80 p-3 dark:bg-white/[0.03]"
                >
                  <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-500" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {act.title}
                      </p>
                      <span className="flex shrink-0 items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" />
                        {timeAgo(act.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {act.message}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add Event Modal */}
      <Modal
        isOpen={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title="Schedule Campus Event"
        subtitle="Add an event to the school calendar"
      >
        <form onSubmit={handleSubmit(onCreateEvent)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Event Title *
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="Annual Science Fair"
              {...register('title', { required: 'Event title is required' })}
            />
            {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title.message}</p>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Date *
              </label>
              <input
                type="date"
                className="input-field"
                {...register('eventDate', { required: 'Date is required' })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Category
              </label>
              <select className="input-field" {...register('category')}>
                {['Academic', 'Exam', 'Holiday', 'Meeting', 'Sports', 'Cultural'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Location
            </label>
            <input type="text" className="input-field" {...register('location')} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Description
            </label>
            <textarea rows={3} className="input-field" {...register('description')} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEventModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Saving...' : 'Schedule Event'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DashboardPage;
