import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Eye,
  Upload,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Phone,
  Mail,
  MapPin,
  UserCheck,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate, toDateInputValue } from '../utils/formatters';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import { TableSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorState } from '../components/StateViews';

const DEFAULT_STUDENT_FORM = {
  fullName: '',
  studentId: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  gender: 'Male',
  address: '',
  classId: '',
  parentName: '',
  parentContact: '',
  admissionDate: new Date().toISOString().slice(0, 10),
  status: 'Active',
};

const StudentsPage = () => {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: 8 });
  const [filters, setFilters] = useState({ q: '', classId: '', gender: '', status: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: DEFAULT_STUDENT_FORM });

  const loadClasses = useCallback(async () => {
    try {
      const { data } = await api.get('/classes');
      setClasses(data.data || []);
    } catch {
      // Handled when creating student
    }
  }, []);

  const loadStudents = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError('');
      try {
        const params = {
          page,
          limit: 8,
          ...(filters.q && { q: filters.q }),
          ...(filters.classId && { classId: filters.classId }),
          ...(filters.gender && { gender: filters.gender }),
          ...(filters.status && { status: filters.status }),
        };
        const { data } = await api.get('/students', { params });
        setStudents(data.data || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0, limit: 8 });
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to fetch students.'));
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  useEffect(() => {
    const timer = setTimeout(() => loadStudents(1), 250);
    return () => clearTimeout(timer);
  }, [loadStudents]);

  const openAddModal = useCallback(() => {
    setEditingStudent(null);
    setImageFile(null);
    setImagePreview('');
    reset({
      ...DEFAULT_STUDENT_FORM,
      classId: classes[0]?._id || '',
    });
    setFormOpen(true);
  }, [classes, reset]);

  useEffect(() => {
    if (searchParams.get('action') === 'add' && isAdmin) {
      openAddModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, isAdmin, openAddModal]);

  const openEditModal = (student) => {
    setEditingStudent(student);
    setImageFile(null);
    setImagePreview('');
    reset({
      fullName: student.fullName,
      studentId: student.studentId,
      email: student.email,
      phone: student.phone,
      dateOfBirth: toDateInputValue(student.dateOfBirth),
      gender: student.gender,
      address: student.address,
      classId: student.classId?._id || student.classId || '',
      parentName: student.parentName,
      parentContact: student.parentContact,
      admissionDate: toDateInputValue(student.admissionDate),
      status: student.status,
    });
    setFormOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const onSubmit = async (values) => {
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([key, val]) => {
        if (val !== undefined && val !== null) formData.append(key, val);
      });
      if (imageFile) {
        formData.append('profileImage', imageFile);
      }

      if (editingStudent) {
        await api.put(`/students/${editingStudent._id}`, formData);
        toast.success('Student record updated.');
      } else {
        await api.post('/students', formData);
        toast.success('Student registered successfully.');
      }
      setFormOpen(false);
      loadStudents(editingStudent ? pagination.page : 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openProfileModal = async (studentId) => {
    setProfileModalOpen(true);
    setProfileLoading(true);
    try {
      const { data } = await api.get(`/students/${studentId}`);
      setSelectedProfile(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setProfileModalOpen(false);
    } finally {
      setProfileLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/students/${deleteTarget._id}`);
      toast.success('Student deleted successfully.');
      setDeleteTarget(null);
      loadStudents(pagination.page);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="glass-card p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Student Directory</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {pagination.total} enrolled student{pagination.total === 1 ? '' : 's'}
            </p>
          </div>
          {isAdmin && (
            <button type="button" onClick={openAddModal} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add New Student
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search name, ID, email, guardian..."
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              className="input-field pl-10"
            />
          </div>
          <select
            value={filters.classId}
            onChange={(e) => setFilters((f) => ({ ...f, classId: e.target.value }))}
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
            value={filters.gender}
            onChange={(e) => setFilters((f) => ({ ...f, gender: e.target.value }))}
            className="input-field"
          >
            <option value="">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            className="input-field"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Graduated">Graduated</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>
      </div>

      {/* Table / Cards */}
      {loading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadStudents(1)} />
      ) : students.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No students match your criteria"
          description="Adjust your search filters or register a new student in the system."
          action={
            isAdmin && (
              <button type="button" onClick={openAddModal} className="btn-primary">
                <Plus className="h-4 w-4" />
                Register Student
              </button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="glass-card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs uppercase text-slate-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Student</th>
                    <th className="px-5 py-3.5 font-semibold">Student ID</th>
                    <th className="px-5 py-3.5 font-semibold">Class</th>
                    <th className="px-5 py-3.5 font-semibold">Guardian & Contact</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
                  {students.map((stu) => (
                    <tr
                      key={stu._id}
                      className="transition hover:bg-slate-50/80 dark:hover:bg-white/[0.03]"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar src={stu.profileImage} name={stu.fullName} size="md" />
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {stu.fullName}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{stu.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-violet-600 dark:text-violet-300">
                        {stu.studentId}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 dark:text-slate-200">
                        {stu.classId ? `${stu.classId.className} - ${stu.classId.section}` : '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                          {stu.parentName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {stu.parentContact}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={stu.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openProfileModal(stu._id)}
                            title="View Profile"
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-violet-500/15 hover:text-violet-500"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(stu)}
                                title="Edit Student"
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-500/15 hover:text-indigo-500"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(stu)}
                                title="Delete Student"
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-500"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card Layout */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {students.map((stu) => (
              <div key={stu._id} className="glass-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={stu.profileImage} name={stu.fullName} size="md" />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{stu.fullName}</p>
                      <p className="font-mono text-xs text-violet-500">{stu.studentId}</p>
                    </div>
                  </div>
                  <StatusBadge status={stu.status} />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <p>
                    Class:{' '}
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {stu.classId ? `${stu.classId.className}-${stu.classId.section}` : '—'}
                    </span>
                  </p>
                  <p>
                    Guardian:{' '}
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {stu.parentName}
                    </span>
                  </p>
                </div>
                <div className="mt-3 flex justify-end gap-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => openProfileModal(stu._id)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Profile
                  </button>
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(stu)}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(stu)}
                        className="rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-500"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between px-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page {pagination.page} of {pagination.pages} ({pagination.total} records)
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => loadStudents(pagination.page - 1)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => loadStudents(pagination.page + 1)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add/Edit Student Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingStudent ? 'Edit Student Record' : 'Register New Student'}
        subtitle="All required fields are validated against MongoDB constraints"
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-slate-300 p-4 dark:border-white/15 sm:flex-row">
            <Avatar
              src={imagePreview || editingStudent?.profileImage}
              name={editingStudent?.fullName || 'Student'}
              size="lg"
            />
            <div className="flex-1 text-center sm:text-left">
              <p className="text-sm font-semibold text-slate-800 dark:text-white">
                Student Profile Photo
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                PNG, JPG or WEBP up to 5MB
              </p>
            </div>
            <label className="btn-secondary cursor-pointer text-xs">
              <Upload className="h-4 w-4" />
              Upload Photo
              <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Full Name *
              </label>
              <input
                type="text"
                className="input-field"
                {...register('fullName', { required: 'Full name is required' })}
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-rose-500">{errors.fullName.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Student ID *
              </label>
              <input
                type="text"
                placeholder="STU-2026-011"
                className="input-field uppercase"
                {...register('studentId', { required: 'Student ID is required' })}
              />
              {errors.studentId && (
                <p className="mt-1 text-xs text-rose-500">{errors.studentId.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Email *
              </label>
              <input
                type="email"
                className="input-field"
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /^\S+@\S+\.\S+$/, message: 'Valid email required' },
                })}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Phone *
              </label>
              <input
                type="text"
                className="input-field"
                {...register('phone', { required: 'Phone is required' })}
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-rose-500">{errors.phone.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Date of Birth *
              </label>
              <input
                type="date"
                className="input-field"
                {...register('dateOfBirth', { required: 'Date of birth is required' })}
              />
              {errors.dateOfBirth && (
                <p className="mt-1 text-xs text-rose-500">{errors.dateOfBirth.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Gender *
              </label>
              <select className="input-field" {...register('gender', { required: true })}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Assigned Class *
              </label>
              <select
                className="input-field"
                {...register('classId', { required: 'Class assignment is required' })}
              >
                <option value="">Select class...</option>
                {classes.map((cls) => (
                  <option key={cls._id} value={cls._id}>
                    {cls.className} - {cls.section} ({cls.classCode})
                  </option>
                ))}
              </select>
              {errors.classId && (
                <p className="mt-1 text-xs text-rose-500">{errors.classId.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Status
              </label>
              <select className="input-field" {...register('status')}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Graduated">Graduated</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Parent / Guardian Name *
              </label>
              <input
                type="text"
                className="input-field"
                {...register('parentName', { required: 'Parent/Guardian name is required' })}
              />
              {errors.parentName && (
                <p className="mt-1 text-xs text-rose-500">{errors.parentName.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Parent Contact *
              </label>
              <input
                type="text"
                className="input-field"
                {...register('parentContact', { required: 'Parent contact is required' })}
              />
              {errors.parentContact && (
                <p className="mt-1 text-xs text-rose-500">{errors.parentContact.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Admission Date *
              </label>
              <input
                type="date"
                className="input-field"
                {...register('admissionDate', { required: 'Admission date is required' })}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Home Address *
              </label>
              <input
                type="text"
                className="input-field"
                {...register('address', { required: 'Address is required' })}
              />
              {errors.address && (
                <p className="mt-1 text-xs text-rose-500">{errors.address.message}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200/70 pt-4 dark:border-white/10">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Saving...' : editingStudent ? 'Save Changes' : 'Register Student'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Student Profile Details Modal */}
      <Modal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Student Profile"
        subtitle="Academic, attendance, and fee overview"
        size="lg"
      >
        {profileLoading || !selectedProfile ? (
          <div className="py-10 text-center text-sm text-slate-400">Loading profile...</div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col items-start gap-4 rounded-2xl bg-slate-50 p-4 dark:bg-white/[0.03] sm:flex-row sm:items-center">
              <Avatar src={selectedProfile.profileImage} name={selectedProfile.fullName} size="xl" />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                    {selectedProfile.fullName}
                  </h4>
                  <StatusBadge status={selectedProfile.status} />
                </div>
                <p className="mt-0.5 font-mono text-xs text-violet-500">
                  {selectedProfile.studentId} •{' '}
                  {selectedProfile.classId
                    ? `${selectedProfile.classId.className} - ${selectedProfile.classId.section}`
                    : 'No Class'}
                </p>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5" /> {selectedProfile.email}
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" /> {selectedProfile.phone}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {selectedProfile.address}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                <p className="text-xs text-slate-500">Attendance Rate</p>
                <p className="mt-1 text-2xl font-bold text-emerald-500">
                  {selectedProfile.attendanceSummary?.attendancePercentage ?? 0}%
                </p>
                <p className="text-xs text-slate-400">
                  {selectedProfile.attendanceSummary?.presentDays ?? 0} of{' '}
                  {selectedProfile.attendanceSummary?.totalDays ?? 0} recorded days
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                <p className="text-xs text-slate-500">Total Fees Paid</p>
                <p className="mt-1 text-2xl font-bold text-violet-500">
                  {formatCurrency(selectedProfile.feeSummary?.paidAmount)}
                </p>
                <p className="text-xs text-slate-400">
                  Billed: {formatCurrency(selectedProfile.feeSummary?.totalFee)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                <p className="text-xs text-slate-500">Pending Balance</p>
                <p className="mt-1 text-2xl font-bold text-amber-500">
                  {formatCurrency(selectedProfile.feeSummary?.remainingAmount)}
                </p>
                <p className="flex items-center gap-1 text-xs text-slate-400">
                  <UserCheck className="h-3.5 w-3.5" /> {selectedProfile.parentName} (
                  {selectedProfile.parentContact})
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div>
                <p className="text-slate-400">Date of Birth</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {formatDate(selectedProfile.dateOfBirth)}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Gender</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {selectedProfile.gender}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Admission Date</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {formatDate(selectedProfile.admissionDate)}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Class Teacher</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {selectedProfile.classId?.classTeacher?.fullName || 'Not assigned'}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Student Record"
        message={`Are you sure you want to remove ${deleteTarget?.fullName} (${deleteTarget?.studentId})? This will also delete their attendance and fee records.`}
      />
    </div>
  );
};

export default StudentsPage;
