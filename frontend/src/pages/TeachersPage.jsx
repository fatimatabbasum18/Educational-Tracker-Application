import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Eye,
  Upload,
  Users,
  BookOpen,
  Mail,
  Phone,
  Award,
  Link2,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, toDateInputValue } from '../utils/formatters';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import { CardGridSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorState } from '../components/StateViews';

const DEFAULT_TEACHER_FORM = {
  fullName: '',
  email: '',
  phone: '',
  subject: '',
  qualification: '',
  experience: 1,
  address: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  status: 'Active',
};

const TeachersPage = () => {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [profileTeacher, setProfileTeacher] = useState(null);
  const [assignTeacher, setAssignTeacher] = useState(null);
  const [assignClassId, setAssignClassId] = useState('');
  const [asClassTeacher, setAsClassTeacher] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: DEFAULT_TEACHER_FORM });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [teacherRes, classRes] = await Promise.all([
        api.get('/teachers', {
          params: {
            limit: 50,
            ...(search && { q: search }),
            ...(statusFilter && { status: statusFilter }),
          },
        }),
        api.get('/classes'),
      ]);
      setTeachers(teacherRes.data.data || []);
      setClasses(classRes.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load teachers.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadData, 250);
    return () => clearTimeout(timer);
  }, [loadData]);

  const openAddModal = () => {
    setEditingTeacher(null);
    setImageFile(null);
    setImagePreview('');
    reset(DEFAULT_TEACHER_FORM);
    setFormOpen(true);
  };

  const openEditModal = (teacher) => {
    setEditingTeacher(teacher);
    setImageFile(null);
    setImagePreview('');
    reset({
      fullName: teacher.fullName,
      email: teacher.email,
      phone: teacher.phone,
      subject: teacher.subject,
      qualification: teacher.qualification,
      experience: teacher.experience,
      address: teacher.address,
      joiningDate: toDateInputValue(teacher.joiningDate),
      status: teacher.status || 'Active',
    });
    setFormOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([k, v]) => {
        if (v !== undefined && v !== null) formData.append(k, v);
      });
      if (imageFile) formData.append('profileImage', imageFile);

      if (editingTeacher) {
        await api.put(`/teachers/${editingTeacher._id}`, formData);
        toast.success('Teacher profile updated.');
      } else {
        await api.post('/teachers', formData);
        toast.success('Teacher added successfully.');
      }
      setFormOpen(false);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignTeacher || !assignClassId) return;
    setAssigning(true);
    try {
      const { data } = await api.post(`/teachers/${assignTeacher._id}/assign-class`, {
        classId: assignClassId,
        asClassTeacher,
      });
      toast.success(data.message);
      setAssignTeacher(null);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAssigning(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/teachers/${deleteTarget._id}`);
      toast.success('Teacher removed from directory.');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Faculty & Teachers</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {teachers.length} faculty member{teachers.length === 1 ? '' : 's'}
            </p>
          </div>
          {isAdmin && (
            <button type="button" onClick={openAddModal} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Teacher
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search teacher name, subject, qualification..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : teachers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No teachers found"
          description="Add faculty members and assign them to classes and subjects."
          action={
            isAdmin && (
              <button type="button" onClick={openAddModal} className="btn-primary">
                <Plus className="h-4 w-4" />
                Add Teacher
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {teachers.map((teacher) => (
            <div key={teacher._id} className="glass-card-hover flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={teacher.profileImage} name={teacher.fullName} size="lg" />
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">
                        {teacher.fullName}
                      </h3>
                      <p className="text-xs font-medium text-violet-500">{teacher.subject}</p>
                    </div>
                  </div>
                  <StatusBadge status={teacher.status || 'Active'} />
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <p className="flex items-center gap-2">
                    <Award className="h-3.5 w-3.5 text-indigo-400" />
                    {teacher.qualification} • {teacher.experience} yrs exp
                  </p>
                  <p className="flex items-center gap-2 truncate">
                    <Mail className="h-3.5 w-3.5 text-violet-400" />
                    {teacher.email}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-emerald-400" />
                    {teacher.phone}
                  </p>
                </div>

                <div className="mt-4">
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Assigned Classes
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {teacher.assignedClasses?.length > 0 ? (
                      teacher.assignedClasses.map((cls) => (
                        <span
                          key={cls._id}
                          className="inline-flex items-center gap-1 rounded-lg bg-violet-500/10 px-2 py-0.5 text-[11px] font-medium text-violet-600 dark:text-violet-300"
                        >
                          <BookOpen className="h-3 w-3" />
                          {cls.className}-{cls.section}
                          {cls.isClassTeacher && ' ★'}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">No classes assigned</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3.5 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setProfileTeacher(teacher)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Profile
                </button>
                {isAdmin && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAssignTeacher(teacher);
                        setAssignClassId(classes[0]?._id || '');
                        setAsClassTeacher(false);
                      }}
                      title="Assign to Class"
                      className="rounded-xl border border-violet-500/25 bg-violet-500/10 px-2.5 py-1.5 text-xs font-semibold text-violet-600 hover:bg-violet-500/20 dark:text-violet-300"
                    >
                      <Link2 className="inline h-3.5 w-3.5 mr-1" />
                      Assign
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(teacher)}
                      title="Edit"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-500/15 hover:text-indigo-500"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(teacher)}
                      title="Delete"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Teacher Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingTeacher ? 'Update Teacher Profile' : 'Add New Teacher'}
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-slate-300 p-4 dark:border-white/15 sm:flex-row">
            <Avatar
              src={imagePreview || editingTeacher?.profileImage}
              name={editingTeacher?.fullName || 'Teacher'}
              size="lg"
            />
            <div className="flex-1 text-center sm:text-left">
              <p className="text-sm font-semibold text-slate-800 dark:text-white">Profile Photo</p>
              <p className="text-xs text-slate-500">JPG, PNG or WEBP up to 5MB</p>
            </div>
            <label className="btn-secondary cursor-pointer text-xs">
              <Upload className="h-4 w-4" />
              Upload
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setImageFile(file);
                    setImagePreview(URL.createObjectURL(file));
                  }
                }}
                className="hidden"
              />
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
                Email *
              </label>
              <input
                type="email"
                className="input-field"
                {...register('email', { required: 'Email is required' })}
              />
              {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>}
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
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Subject *
              </label>
              <input
                type="text"
                placeholder="Mathematics, Physics..."
                className="input-field"
                {...register('subject', { required: 'Subject is required' })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Qualification *
              </label>
              <input
                type="text"
                placeholder="M.Sc., Ph.D..."
                className="input-field"
                {...register('qualification', { required: 'Qualification is required' })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Experience (Years) *
              </label>
              <input
                type="number"
                min={0}
                className="input-field"
                {...register('experience', { required: 'Experience is required', min: 0 })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Joining Date *
              </label>
              <input
                type="date"
                className="input-field"
                {...register('joiningDate', { required: 'Joining date is required' })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Status
              </label>
              <select className="input-field" {...register('status')}>
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Address *
              </label>
              <input
                type="text"
                className="input-field"
                {...register('address', { required: 'Address is required' })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200/70 pt-4 dark:border-white/10">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Saving...' : editingTeacher ? 'Save Changes' : 'Add Teacher'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Teacher Profile Modal */}
      <Modal
        isOpen={Boolean(profileTeacher)}
        onClose={() => setProfileTeacher(null)}
        title="Teacher Profile"
        size="md"
      >
        {profileTeacher && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4 dark:bg-white/[0.03]">
              <Avatar
                src={profileTeacher.profileImage}
                name={profileTeacher.fullName}
                size="xl"
              />
              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                  {profileTeacher.fullName}
                </h4>
                <p className="text-sm font-medium text-violet-500">{profileTeacher.subject}</p>
                <div className="mt-1">
                  <StatusBadge status={profileTeacher.status || 'Active'} />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-400">Qualification</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {profileTeacher.qualification}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Experience</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {profileTeacher.experience} years
                </p>
              </div>
              <div>
                <p className="text-slate-400">Joining Date</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {formatDate(profileTeacher.joiningDate)}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Phone</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {profileTeacher.phone}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-400">Address</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {profileTeacher.address}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Assign Teacher to Class Modal */}
      <Modal
        isOpen={Boolean(assignTeacher)}
        onClose={() => setAssignTeacher(null)}
        title="Assign Teacher to Class"
        subtitle={`Assigning ${assignTeacher?.fullName || ''}`}
        size="sm"
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Select Class
            </label>
            <select
              value={assignClassId}
              onChange={(e) => setAssignClassId(e.target.value)}
              className="input-field"
              required
            >
              <option value="">Choose a class...</option>
              {classes.map((cls) => (
                <option key={cls._id} value={cls._id}>
                  {cls.className} - {cls.section} ({cls.classCode})
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={asClassTeacher}
              onChange={(e) => setAsClassTeacher(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
            />
            Set as Primary Class Teacher
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAssignTeacher(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={assigning} className="btn-primary">
              {assigning ? 'Assigning...' : 'Confirm Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Teacher"
        message={`Remove ${deleteTarget?.fullName} from the faculty? They will be unassigned from any linked classes.`}
      />
    </div>
  );
};

export default TeachersPage;
