import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, CheckCheck, Save, History, BarChart3 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';
import { TableSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorState } from '../components/StateViews';

const STATUS_OPTIONS = ['Present', 'Absent', 'Late', 'Leave'];

const STATUS_BUTTON_COLORS = {
  Present: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
  Absent: 'border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-300',
  Late: 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300',
  Leave: 'border-sky-500/40 bg-sky-500/15 text-sky-600 dark:text-sky-300',
};

const AttendancePage = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('mark');
  const [classes, setClasses] = useState([]);

  // Mark / Edit state
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [sheet, setSheet] = useState([]);
  const [alreadyMarked, setAlreadyMarked] = useState(false);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetError, setSheetError] = useState('');
  const [saving, setSaving] = useState(false);

  // History state
  const [history, setHistory] = useState([]);
  const [historyFilters, setHistoryFilters] = useState({
    classId: '',
    status: '',
    startDate: '',
    endDate: '',
  });
  const [historyLoading, setHistoryLoading] = useState(false);

  // Report state
  const [reportMode, setReportMode] = useState('monthly');
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7));
  const [reportDate, setReportDate] = useState(new Date().toISOString().slice(0, 10));
  const [reportClassId, setReportClassId] = useState('');
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    api
      .get('/classes')
      .then(({ data }) => {
        const list = data.data || [];
        setClasses(list);
        if (list.length > 0) setSelectedClass(list[0]._id);
      })
      .catch(() => {});
  }, []);

  const loadSheet = useCallback(async () => {
    if (!selectedClass || !selectedDate) return;
    setSheetLoading(true);
    setSheetError('');
    try {
      const { data } = await api.get('/attendance/sheet', {
        params: { classId: selectedClass, date: selectedDate },
      });
      setAlreadyMarked(data.data.alreadyMarked);
      setSheet(
        (data.data.sheet || []).map((row) => ({
          ...row,
          status: row.status || 'Present',
          remarks: row.remarks || '',
        }))
      );
    } catch (err) {
      setSheetError(getErrorMessage(err, 'Unable to load attendance sheet.'));
    } finally {
      setSheetLoading(false);
    }
  }, [selectedClass, selectedDate]);

  useEffect(() => {
    if (activeTab === 'mark' && selectedClass) {
      loadSheet();
    }
  }, [activeTab, selectedClass, selectedDate, loadSheet]);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const params = {
        limit: 50,
        ...(historyFilters.classId && { classId: historyFilters.classId }),
        ...(historyFilters.status && { status: historyFilters.status }),
        ...(historyFilters.startDate && { startDate: historyFilters.startDate }),
        ...(historyFilters.endDate && { endDate: historyFilters.endDate }),
      };
      const { data } = await api.get('/attendance/history', { params });
      setHistory(data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setHistoryLoading(false);
    }
  }, [historyFilters, toast]);

  useEffect(() => {
    if (activeTab === 'history') loadHistory();
  }, [activeTab, loadHistory]);

  const loadReport = useCallback(async () => {
    setReportLoading(true);
    try {
      const params = {
        ...(reportClassId && { classId: reportClassId }),
        ...(reportMode === 'monthly' ? { month: reportMonth } : { date: reportDate }),
      };
      const { data } = await api.get('/attendance/report', { params });
      setReportData(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setReportLoading(false);
    }
  }, [reportClassId, reportMode, reportMonth, reportDate, toast]);

  useEffect(() => {
    if (activeTab === 'report') loadReport();
  }, [activeTab, loadReport]);

  const updateStudentRow = (studentId, patch) => {
    setSheet((prev) =>
      prev.map((row) => (row.student._id === studentId ? { ...row, ...patch } : row))
    );
  };

  const markAllAs = (status) => {
    setSheet((prev) => prev.map((row) => ({ ...row, status })));
  };

  const handleSaveAttendance = async () => {
    if (sheet.length === 0) return;
    setSaving(true);
    try {
      const records = sheet.map((row) => ({
        studentId: row.student._id,
        status: row.status,
        remarks: row.remarks,
      }));
      const { data } = await api.post('/attendance/mark', {
        classId: selectedClass,
        date: selectedDate,
        records,
      });
      toast.success(data.message);
      loadSheet();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation Tabs */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Attendance Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Daily roll call with duplicate protection, history logs, and percentage analytics
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'mark', label: 'Mark / Edit', icon: CalendarCheck },
            { id: 'history', label: 'History', icon: History },
            { id: 'report', label: 'Analytics Report', icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Mark / Edit Attendance */}
      {activeTab === 'mark' && (
        <div className="space-y-4">
          <div className="glass-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-end">
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                  Select Class
                </label>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="input-field"
                >
                  {classes.map((cls) => (
                    <option key={cls._id} value={cls._id}>
                      {cls.className} - {cls.section} ({cls.classCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                  Attendance Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => markAllAs('Present')}
                className="btn-secondary text-xs"
              >
                <CheckCheck className="h-4 w-4 text-emerald-500" />
                All Present
              </button>
              <button
                type="button"
                disabled={saving || sheet.length === 0}
                onClick={handleSaveAttendance}
                className="btn-primary text-xs"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : alreadyMarked ? 'Update Attendance' : 'Save Attendance'}
              </button>
            </div>
          </div>

          {alreadyMarked && (
            <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-2.5 text-xs font-medium text-violet-700 dark:text-violet-300">
              Attendance for this class on {selectedDate} has already been recorded. Any changes you
              save will update the existing entries without creating duplicates.
            </div>
          )}

          {sheetLoading ? (
            <TableSkeleton rows={5} cols={4} />
          ) : sheetError ? (
            <ErrorState message={sheetError} onRetry={loadSheet} />
          ) : sheet.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No active students in this class"
              description="Assign active students to this class before marking attendance."
            />
          ) : (
            <div className="glass-card divide-y divide-slate-200/70 dark:divide-white/10">
              {sheet.map((row) => (
                <div
                  key={row.student._id}
                  className="flex flex-col justify-between gap-3 p-4 lg:flex-row lg:items-center"
                >
                  <div className="flex items-center gap-3">
                    <Avatar src={row.student.profileImage} name={row.student.fullName} size="md" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {row.student.fullName}
                      </p>
                      <p className="font-mono text-xs text-violet-500">{row.student.studentId}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {STATUS_OPTIONS.map((status) => {
                      const active = row.status === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => updateStudentRow(row.student._id, { status })}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? STATUS_BUTTON_COLORS[status]
                              : 'border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/5'
                          }`}
                        >
                          {status}
                        </button>
                      );
                    })}
                    <input
                      type="text"
                      placeholder="Optional note..."
                      value={row.remarks}
                      onChange={(e) =>
                        updateStudentRow(row.student._id, { remarks: e.target.value })
                      }
                      className="input-field w-full py-1.5 text-xs sm:w-44"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Attendance History */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="glass-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
            <select
              value={historyFilters.classId}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, classId: e.target.value }))}
              className="input-field"
            >
              <option value="">All Classes</option>
              {classes.map((cls) => (
                <option key={cls._id} value={cls._id}>
                  {cls.className} - {cls.section}
                </option>
              ))}
            </select>
            <select
              value={historyFilters.status}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, status: e.target.value }))}
              className="input-field"
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={historyFilters.startDate}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, startDate: e.target.value }))}
              className="input-field"
              title="Start Date"
            />
            <input
              type="date"
              value={historyFilters.endDate}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, endDate: e.target.value }))}
              className="input-field"
              title="End Date"
            />
          </div>

          {historyLoading ? (
            <TableSkeleton rows={6} cols={5} />
          ) : history.length === 0 ? (
            <EmptyState
              icon={History}
              title="No attendance history found"
              description="Attendance logs will appear here once daily roll calls are saved."
            />
          ) : (
            <div className="glass-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs uppercase text-slate-500 dark:border-white/10 dark:bg-white/[0.02]">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Student</th>
                      <th className="px-5 py-3">Class</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
                    {history.map((rec) => (
                      <tr key={rec._id}>
                        <td className="px-5 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                          {rec.dateKey}
                        </td>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {rec.student?.fullName || '—'}
                          </p>
                          <p className="text-xs text-violet-500">{rec.student?.studentId}</p>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {rec.classId
                            ? `${rec.classId.className} - ${rec.classId.section}`
                            : '—'}
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={rec.status} />
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-500">{rec.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Daily & Monthly Attendance Report */}
      {activeTab === 'report' && (
        <div className="space-y-4">
          <div className="glass-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
            <select
              value={reportMode}
              onChange={(e) => setReportMode(e.target.value)}
              className="input-field"
            >
              <option value="monthly">Monthly Attendance Report</option>
              <option value="daily">Daily Attendance Report</option>
            </select>

            {reportMode === 'monthly' ? (
              <input
                type="month"
                value={reportMonth}
                onChange={(e) => setReportMonth(e.target.value)}
                className="input-field"
              />
            ) : (
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="input-field"
              />
            )}

            <select
              value={reportClassId}
              onChange={(e) => setReportClassId(e.target.value)}
              className="input-field"
            >
              <option value="">All Classes</option>
              {classes.map((cls) => (
                <option key={cls._id} value={cls._id}>
                  {cls.className} - {cls.section}
                </option>
              ))}
            </select>
          </div>

          {reportData?.totals && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="glass-card p-4">
                <p className="text-xs text-slate-400">Overall Rate</p>
                <p className="mt-1 text-xl font-bold text-violet-500">
                  {reportData.totals.overallRate}%
                </p>
              </div>
              <div className="glass-card p-4">
                <p className="text-xs text-slate-400">Present</p>
                <p className="mt-1 text-xl font-bold text-emerald-500">
                  {reportData.totals.present}
                </p>
              </div>
              <div className="glass-card p-4">
                <p className="text-xs text-slate-400">Absent</p>
                <p className="mt-1 text-xl font-bold text-rose-500">{reportData.totals.absent}</p>
              </div>
              <div className="glass-card p-4">
                <p className="text-xs text-slate-400">Late</p>
                <p className="mt-1 text-xl font-bold text-amber-500">{reportData.totals.late}</p>
              </div>
              <div className="glass-card p-4">
                <p className="text-xs text-slate-400">On Leave</p>
                <p className="mt-1 text-xl font-bold text-sky-500">{reportData.totals.leave}</p>
              </div>
            </div>
          )}

          {reportLoading ? (
            <TableSkeleton rows={5} cols={6} />
          ) : !reportData?.students?.length ? (
            <EmptyState
              icon={BarChart3}
              title="No attendance data for this period"
              description="Try selecting a different month, date, or class."
            />
          ) : (
            <div className="glass-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs uppercase text-slate-500 dark:border-white/10 dark:bg-white/[0.02]">
                    <tr>
                      <th className="px-5 py-3">Student</th>
                      <th className="px-5 py-3">Class</th>
                      <th className="px-5 py-3">Present</th>
                      <th className="px-5 py-3">Absent</th>
                      <th className="px-5 py-3">Late / Leave</th>
                      <th className="px-5 py-3">Attendance %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
                    {reportData.students.map((row) => (
                      <tr key={row._id}>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {row.studentName}
                          </p>
                          <p className="font-mono text-xs text-violet-500">{row.studentCode}</p>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {row.className}
                        </td>
                        <td className="px-5 py-3 font-semibold text-emerald-500">{row.present}</td>
                        <td className="px-5 py-3 font-semibold text-rose-500">{row.absent}</td>
                        <td className="px-5 py-3 text-xs text-slate-500">
                          {row.late} Late • {row.leave} Leave
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-500"
                                style={{ width: `${row.attendancePercentage}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-slate-800 dark:text-white">
                              {row.attendancePercentage}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AttendancePage;
