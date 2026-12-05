import { useCallback, useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet, Printer, FileBarChart2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { exportTableToPDF, exportToCSV, formatCurrency, formatDate } from '../utils/formatters';
import { TableSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorState } from '../components/StateViews';

const REPORT_TYPES = [
  { id: 'students', label: 'Student Report', endpoint: '/reports/students' },
  { id: 'teachers', label: 'Teacher Report', endpoint: '/reports/teachers' },
  { id: 'attendance', label: 'Attendance Report', endpoint: '/reports/attendance' },
  { id: 'fees', label: 'Fee Report', endpoint: '/reports/fees' },
  { id: 'classes', label: 'Class Report', endpoint: '/reports/classes' },
];

const ReportsPage = () => {
  const toast = useToast();
  const [reportType, setReportType] = useState('students');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const activeConfig = REPORT_TYPES.find((r) => r.id === reportType) || REPORT_TYPES[0];

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
      };
      const { data } = await api.get(activeConfig.endpoint, { params });
      setRows(data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load report data.'));
    } finally {
      setLoading(false);
    }
  }, [activeConfig.endpoint, startDate, endDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const buildTableShape = () => {
    switch (reportType) {
      case 'students':
        return {
          headers: ['Student ID', 'Full Name', 'Class', 'Gender', 'Phone', 'Admission Date', 'Status'],
          body: rows.map((r) => [
            r.studentId,
            r.fullName,
            r.classId ? `${r.classId.className}-${r.classId.section}` : '—',
            r.gender,
            r.phone,
            formatDate(r.admissionDate),
            r.status,
          ]),
        };
      case 'teachers':
        return {
          headers: ['Full Name', 'Subject', 'Qualification', 'Experience', 'Assigned Classes', 'Status'],
          body: rows.map((r) => [
            r.fullName,
            r.subject,
            r.qualification,
            `${r.experience} yrs`,
            r.assignedClassesLabel || '—',
            r.status || 'Active',
          ]),
        };
      case 'attendance':
        return {
          headers: ['Date', 'Student ID', 'Student Name', 'Class', 'Status', 'Remarks'],
          body: rows.map((r) => [
            r.dateKey,
            r.student?.studentId || '—',
            r.student?.fullName || '—',
            r.classId ? `${r.classId.className}-${r.classId.section}` : '—',
            r.status,
            r.remarks || '—',
          ]),
        };
      case 'fees':
        return {
          headers: ['Receipt #', 'Student', 'Class', 'Total', 'Paid', 'Remaining', 'Status', 'Date'],
          body: rows.map((r) => [
            r.receiptNumber,
            r.student?.fullName || '—',
            r.classId ? `${r.classId.className}-${r.classId.section}` : '—',
            formatCurrency(r.totalFee),
            formatCurrency(r.paidAmount),
            formatCurrency(r.remainingAmount),
            r.paymentStatus,
            formatDate(r.paymentDate),
          ]),
        };
      case 'classes':
        return {
          headers: ['Class Code', 'Class Name', 'Section', 'Room', 'Class Teacher', 'Students', 'Year'],
          body: rows.map((r) => [
            r.classCode,
            r.className,
            r.section,
            r.roomNumber,
            r.classTeacher?.fullName || 'Unassigned',
            String(r.studentCount ?? 0),
            r.academicYear,
          ]),
        };
      default:
        return { headers: [], body: [] };
    }
  };

  const { headers, body } = buildTableShape();

  const handleExportCSV = () => {
    if (body.length === 0) {
      toast.warning('No rows available to export.');
      return;
    }
    exportToCSV(`edutrack-${reportType}-report`, headers, body);
    toast.success('CSV report downloaded.');
  };

  const handleExportPDF = () => {
    if (body.length === 0) {
      toast.warning('No rows available to export.');
      return;
    }
    const subtitle =
      startDate || endDate
        ? `Range: ${startDate || 'Start'} to ${endDate || 'Present'}`
        : `Generated ${formatDate(new Date())}`;
    exportTableToPDF({
      title: activeConfig.label,
      subtitle,
      headers,
      rows: body,
      filename: `edutrack-${reportType}-report`,
    });
    toast.success('PDF report downloaded.');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="no-print glass-card space-y-4 p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Academic & Financial Reports
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Filter by date and export verified records to PDF, CSV, or Print
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleExportCSV} className="btn-secondary text-xs">
              <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
              Export CSV
            </button>
            <button type="button" onClick={handleExportPDF} className="btn-primary text-xs">
              <FileDown className="h-4 w-4" />
              Export PDF
            </button>
            <button type="button" onClick={handlePrint} className="btn-secondary text-xs">
              <Printer className="h-4 w-4 text-violet-500" />
              Print
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {REPORT_TYPES.map((type) => (
            <button
              key={type.id}
              type="button"
              onClick={() => setReportType(type.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                reportType === type.id
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>

        {reportType !== 'classes' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                From Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                To Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="btn-secondary w-full"
              >
                Reset Date Filter
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Printable Report Table */}
      <div className="print-container">
        <div className="mb-4 hidden print:block">
          <h1 className="text-xl font-bold">EduTrack — {activeConfig.label}</h1>
          <p className="text-xs text-slate-600">Generated on {formatDate(new Date())}</p>
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadReport} />
        ) : body.length === 0 ? (
          <EmptyState
            icon={FileBarChart2}
            title="No records match this report"
            description="Try clearing or adjusting the date range filters."
          />
        ) : (
          <div className="glass-card print-container overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs uppercase text-slate-500 dark:border-white/10 dark:bg-white/[0.02]">
                  <tr>
                    {headers.map((h) => (
                      <th key={h} className="px-4 py-3 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
                  {body.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/60 dark:hover:bg-white/[0.02]">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-4 py-3 text-xs text-slate-700 dark:text-slate-200">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
