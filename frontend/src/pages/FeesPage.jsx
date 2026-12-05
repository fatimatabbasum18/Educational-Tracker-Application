import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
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
  Search,
  Plus,
  CreditCard,
  FileDown,
  DollarSign,
  Receipt,
  Trash2,
  Eye,
  TrendingUp,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate, generateFeeReceiptPDF } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import { TableSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorState } from '../components/StateViews';

const FeesPage = () => {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState('records');
  const [fees, setFees] = useState([]);
  const [summary, setSummary] = useState({ totalBilled: 0, totalCollected: 0, totalPending: 0 });
  const [monthlyReport, setMonthlyReport] = useState([]);
  const [students, setStudents] = useState([]);
  const [filters, setFilters] = useState({ q: '', paymentStatus: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [paymentModalFee, setPaymentModalFee] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    addPayment: '',
    paymentMethod: 'Card',
    notes: '',
  });
  const [updatingPayment, setUpdatingPayment] = useState(false);

  const [receiptFee, setReceiptFee] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      student: '',
      feeTitle: 'Tuition Fee',
      totalFee: 2400,
      paidAmount: 0,
      paymentDate: new Date().toISOString().slice(0, 10),
      dueDate: '',
      paymentMethod: 'Cash',
      notes: '',
    },
  });

  const totalFeeVal = Number(watch('totalFee')) || 0;
  const paidAmountVal = Number(watch('paidAmount')) || 0;
  const computedRemaining = Math.max(0, totalFeeVal - paidAmountVal);

  const loadFees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [feeRes, studentRes, monthlyRes] = await Promise.all([
        api.get('/fees', {
          params: {
            limit: 50,
            ...(filters.q && { q: filters.q }),
            ...(filters.paymentStatus && { paymentStatus: filters.paymentStatus }),
          },
        }),
        api.get('/students', { params: { limit: 100 } }),
        api.get('/fees/reports/monthly'),
      ]);
      setFees(feeRes.data.data || []);
      setSummary(
        feeRes.data.summary || { totalBilled: 0, totalCollected: 0, totalPending: 0 }
      );
      setStudents(studentRes.data.data || []);
      setMonthlyReport(monthlyRes.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load fee records.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(loadFees, 250);
    return () => clearTimeout(timer);
  }, [loadFees]);

  const openAddModal = useCallback(() => {
    reset({
      student: students[0]?._id || '',
      feeTitle: 'Tuition Fee',
      totalFee: 2400,
      paidAmount: 0,
      paymentDate: new Date().toISOString().slice(0, 10),
      dueDate: '',
      paymentMethod: 'Cash',
      notes: '',
    });
    setAddOpen(true);
  }, [students, reset]);

  useEffect(() => {
    if (searchParams.get('action') === 'add' && isAdmin) {
      openAddModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, isAdmin, openAddModal]);

  const onCreateFee = async (values) => {
    try {
      await api.post('/fees', values);
      toast.success('Fee record created.');
      setAddOpen(false);
      loadFees();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openPaymentModal = (fee) => {
    setPaymentModalFee(fee);
    setPaymentForm({
      addPayment: fee.remainingAmount || '',
      paymentMethod: fee.paymentMethod || 'Card',
      notes: '',
    });
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!paymentModalFee) return;
    setUpdatingPayment(true);
    try {
      await api.put(`/fees/${paymentModalFee._id}`, {
        addPayment: Number(paymentForm.addPayment),
        paymentMethod: paymentForm.paymentMethod,
        notes: paymentForm.notes,
      });
      toast.success('Payment recorded and balance updated.');
      setPaymentModalFee(null);
      loadFees();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdatingPayment(false);
    }
  };

  const openReceiptModal = async (feeId) => {
    try {
      const { data } = await api.get(`/fees/${feeId}`);
      setReceiptFee(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/fees/${deleteTarget._id}`);
      toast.success('Fee record deleted.');
      setDeleteTarget(null);
      loadFees();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-card p-5">
          <p className="text-xs font-semibold uppercase text-slate-400">Total Billed</p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            {formatCurrency(summary.totalBilled)}
          </p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs font-semibold uppercase text-slate-400">Fees Collected</p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-emerald-500">
            {formatCurrency(summary.totalCollected)}
          </p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs font-semibold uppercase text-slate-400">Pending Balances</p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-amber-500">
            {formatCurrency(summary.totalPending)}
          </p>
        </div>
      </div>

      {/* Controls & Tabs */}
      <div className="glass-card p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('records')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                tab === 'records'
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white'
                  : 'btn-secondary'
              }`}
            >
              <CreditCard className="h-4 w-4" />
              Fee Ledger
            </button>
            <button
              type="button"
              onClick={() => setTab('monthly')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                tab === 'monthly'
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white'
                  : 'btn-secondary'
              }`}
            >
              <TrendingUp className="h-4 w-4" />
              Monthly Collections
            </button>
          </div>
          {isAdmin && (
            <button type="button" onClick={openAddModal} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Fee Record
            </button>
          )}
        </div>

        {tab === 'records' && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search student name, student ID, receipt number..."
                value={filters.q}
                onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
                className="input-field pl-10"
              />
            </div>
            <select
              value={filters.paymentStatus}
              onChange={(e) => setFilters((f) => ({ ...f, paymentStatus: e.target.value }))}
              className="input-field"
            >
              <option value="">All Payment Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Unpaid">Unpaid</option>
            </select>
          </div>
        )}
      </div>

      {/* Main Content */}
      {tab === 'monthly' ? (
        <div className="glass-card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
            Monthly Collection Report
          </h3>
          {monthlyReport.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No monthly collections yet"
              description="Fee records will populate monthly collection analytics automatically."
            />
          ) : (
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyReport}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    formatter={(val) => formatCurrency(val)}
                    contentStyle={{
                      backgroundColor: '#121324',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      color: '#fff',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="collected" name="Collected" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      ) : loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadFees} />
      ) : fees.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No fee records found"
          description="Create a tuition invoice or adjust your search filters."
          action={
            isAdmin && (
              <button type="button" onClick={openAddModal} className="btn-primary">
                <Plus className="h-4 w-4" />
                Create Fee Invoice
              </button>
            )
          }
        />
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs uppercase text-slate-500 dark:border-white/10 dark:bg-white/[0.02]">
                <tr>
                  <th className="px-5 py-3.5">Receipt & Title</th>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Total Fee</th>
                  <th className="px-5 py-3.5">Paid</th>
                  <th className="px-5 py-3.5">Remaining</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
                {fees.map((fee) => (
                  <tr
                    key={fee._id}
                    className="transition hover:bg-slate-50/70 dark:hover:bg-white/[0.03]"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-bold text-violet-500">
                        {fee.receiptNumber}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{fee.feeTitle}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {fee.student?.fullName || '—'}
                      </p>
                      <p className="text-xs text-slate-400">
                        {fee.student?.studentId} •{' '}
                        {fee.classId ? `${fee.classId.className}-${fee.classId.section}` : ''}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-medium">{formatCurrency(fee.totalFee)}</td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-500">
                      {formatCurrency(fee.paidAmount)}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-amber-500">
                      {formatCurrency(fee.remainingAmount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={fee.paymentStatus} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {isAdmin && fee.remainingAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => openPaymentModal(fee)}
                            title="Record Payment"
                            className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-600 hover:bg-emerald-500/25 dark:text-emerald-300"
                          >
                            <DollarSign className="inline h-3.5 w-3.5" />
                            Pay
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openReceiptModal(fee._id)}
                          title="View Receipt & History"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-violet-500/15 hover:text-violet-500"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => generateFeeReceiptPDF(fee)}
                          title="Download PDF Receipt"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-500/15 hover:text-indigo-500"
                        >
                          <FileDown className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(fee)}
                            title="Delete"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Fee Modal */}
      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title="Create Fee Record"
        subtitle="Remaining balance and status calculate automatically"
        size="md"
      >
        <form onSubmit={handleSubmit(onCreateFee)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Student *
            </label>
            <select
              className="input-field"
              {...register('student', { required: 'Student is required' })}
            >
              <option value="">Select student...</option>
              {students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.fullName} ({s.studentId})
                </option>
              ))}
            </select>
            {errors.student && (
              <p className="mt-1 text-xs text-rose-500">{errors.student.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Fee Description
            </label>
            <input type="text" className="input-field" {...register('feeTitle')} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Total Fee (USD) *
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                className="input-field"
                {...register('totalFee', { required: true, min: 0 })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Paid Amount (USD)
              </label>
              <input
                type="number"
                min={0}
                max={totalFeeVal}
                step="0.01"
                className="input-field"
                {...register('paidAmount', {
                  min: 0,
                  validate: (v) =>
                    Number(v) <= totalFeeVal || 'Paid amount cannot exceed total fee',
                })}
              />
              {errors.paidAmount && (
                <p className="mt-1 text-xs text-rose-500">{errors.paidAmount.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Payment Date
              </label>
              <input type="date" className="input-field" {...register('paymentDate')} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Payment Method
              </label>
              <select className="input-field" {...register('paymentMethod')}>
                {['Cash', 'Card', 'Bank Transfer', 'Online', 'Check'].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl bg-violet-500/10 px-4 py-3 text-xs font-semibold text-violet-600 dark:text-violet-300">
            Calculated Remaining Balance: {formatCurrency(computedRemaining)}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Notes
            </label>
            <input type="text" className="input-field" {...register('notes')} />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Saving...' : 'Save Fee Record'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        isOpen={Boolean(paymentModalFee)}
        onClose={() => setPaymentModalFee(null)}
        title="Record Fee Payment"
        subtitle={`${paymentModalFee?.student?.fullName || ''} • Remaining: ${formatCurrency(
          paymentModalFee?.remainingAmount
        )}`}
        size="sm"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Payment Amount (USD) *
            </label>
            <input
              type="number"
              min={1}
              max={paymentModalFee?.remainingAmount || 999999}
              step="0.01"
              value={paymentForm.addPayment}
              onChange={(e) => setPaymentForm((p) => ({ ...p, addPayment: e.target.value }))}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Payment Method
            </label>
            <select
              value={paymentForm.paymentMethod}
              onChange={(e) => setPaymentForm((p) => ({ ...p, paymentMethod: e.target.value }))}
              className="input-field"
            >
              {['Cash', 'Card', 'Bank Transfer', 'Online', 'Check'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Note
            </label>
            <input
              type="text"
              placeholder="Installment #2"
              value={paymentForm.notes}
              onChange={(e) => setPaymentForm((p) => ({ ...p, notes: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPaymentModalFee(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={updatingPayment} className="btn-primary">
              {updatingPayment ? 'Processing...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Receipt & Payment History Modal */}
      <Modal
        isOpen={Boolean(receiptFee)}
        onClose={() => setReceiptFee(null)}
        title="Fee Receipt & Payment History"
        subtitle={receiptFee?.receiptNumber}
        size="md"
      >
        {receiptFee && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-white/[0.03]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {receiptFee.student?.fullName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {receiptFee.student?.studentId} • {receiptFee.feeTitle}
                  </p>
                </div>
                <StatusBadge status={receiptFee.paymentStatus} />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <p className="text-slate-400">Total Fee</p>
                  <p className="font-bold">{formatCurrency(receiptFee.totalFee)}</p>
                </div>
                <div>
                  <p className="text-slate-400">Paid</p>
                  <p className="font-bold text-emerald-500">
                    {formatCurrency(receiptFee.paidAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Remaining</p>
                  <p className="font-bold text-amber-500">
                    {formatCurrency(receiptFee.remainingAmount)}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-slate-400">
                <Receipt className="h-3.5 w-3.5" /> Payment History
              </h4>
              {receiptFee.paymentHistory?.length ? (
                <div className="divide-y divide-slate-200/70 rounded-xl border border-slate-200 dark:divide-white/10 dark:border-white/10">
                  {receiptFee.paymentHistory.map((p, i) => (
                    <div key={p._id || i} className="flex items-center justify-between p-3 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {formatCurrency(p.amount)} • {p.paymentMethod}
                        </p>
                        <p className="text-slate-400">{p.note || 'Payment recorded'}</p>
                      </div>
                      <span className="text-slate-400">{formatDate(p.paymentDate)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No payments recorded yet.</p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => generateFeeReceiptPDF(receiptFee)}
                className="btn-primary"
              >
                <FileDown className="h-4 w-4" />
                Download PDF Receipt
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Fee Record"
        message={`Delete receipt ${deleteTarget?.receiptNumber} for ${deleteTarget?.student?.fullName}?`}
      />
    </div>
  );
};

export default FeesPage;
