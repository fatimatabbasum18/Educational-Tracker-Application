import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Eye,
  BookOpen,
  Users,
  Clock,
  MapPin,
  UserPlus,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import { CardGridSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorState } from '../components/StateViews';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DEFAULT_CLASS_FORM = {
  className: '',
  classCode: '',
  section: 'A',
  classTeacher: '',
  roomNumber: '',
  academicYear: '2026-2027',
  capacity: 35,
};

const ClassesPage = () => {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [assignedTeacherIds, setAssignedTeacherIds] = useState([]);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [classDetail, setClassDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [scheduleSlot, setScheduleSlot] = useState({
    day: 'Monday',
    startTime: '09:00',
    endTime: '10:00',
    subject: '',
    teacher: '',
  });
  const [savingSchedule, setSavingSchedule] = useState(false);

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [assigningStudents, setAssigningStudents] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: DEFAULT_CLASS_FORM });

  const loadClasses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [classRes, teacherRes] = await Promise.all([
        api.get('/classes', { params: { ...(search && { q: search }) } }),
        api.get('/teachers', { params: { limit: 100 } }),
      ]);
      setClasses(classRes.data.data || []);
      setTeachers(teacherRes.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load classes.'));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(loadClasses, 250);
    return () => clearTimeout(timer);
  }, [loadClasses]);

  const openCreateModal = () => {
    setEditingClass(null);
    setAssignedTeacherIds([]);
    reset(DEFAULT_CLASS_FORM);
    setFormOpen(true);
  };

  const openEditModal = (cls) => {
    setEditingClass(cls);
    setAssignedTeacherIds((cls.assignedTeachers || []).map((t) => t._id || t));
    reset({
      className: cls.className,
      classCode: cls.classCode,
      section: cls.section,
      classTeacher: cls.classTeacher?._id || '',
      roomNumber: cls.roomNumber,
      academicYear: cls.academicYear,
      capacity: cls.capacity || 35,
    });
    setFormOpen(true);
  };

  const toggleTeacherAssignment = (teacherId) => {
    setAssignedTeacherIds((prev) =>
      prev.includes(teacherId) ? prev.filter((id) => id !== teacherId) : [...prev, teacherId]
    );
  };

  const onSubmit = async (values) => {
    try {
      const payload = {
        ...values,
        classTeacher: values.classTeacher || null,
        assignedTeachers: assignedTeacherIds,
      };
      if (editingClass) {
        await api.put(`/classes/${editingClass._id}`, payload);
        toast.success('Class updated successfully.');
      } else {
        await api.post('/classes', payload);
        toast.success('Class created successfully.');
      }
      setFormOpen(false);
      loadClasses();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openClassDetail = async (id) => {
    setDetailModalOpen(true);
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/classes/${id}`);
      setClassDetail(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDetailModalOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAddScheduleSlot = async (e) => {
    e.preventDefault();
    if (!classDetail || !scheduleSlot.subject.trim()) return;
    setSavingSchedule(true);
    try {
      const updatedSchedule = [
        ...(classDetail.schedule || []).map((s) => ({
          day: s.day,
          startTime: s.startTime,
          endTime: s.endTime,
          subject: s.subject,
          teacher: s.teacher?._id || s.teacher || null,
        })),
        {
          ...scheduleSlot,
          teacher: scheduleSlot.teacher || null,
        },
      ];
      await api.put(`/classes/${classDetail._id}`, { schedule: updatedSchedule });
      toast.success('Schedule slot added.');
      setScheduleSlot({
        day: 'Monday',
        startTime: '09:00',
        endTime: '10:00',
        subject: '',
        teacher: '',
      });
      openClassDetail(classDetail._id);
      loadClasses();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleRemoveScheduleSlot = async (slotIndex) => {
    if (!classDetail) return;
    try {
      const updatedSchedule = (classDetail.schedule || [])
        .filter((_, idx) => idx !== slotIndex)
        .map((s) => ({
          day: s.day,
          startTime: s.startTime,
          endTime: s.endTime,
          subject: s.subject,
          teacher: s.teacher?._id || s.teacher || null,
        }));
      await api.put(`/classes/${classDetail._id}`, { schedule: updatedSchedule });
      toast.success('Schedule slot removed.');
      openClassDetail(classDetail._id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openAssignStudentsModal = async () => {
    setAssignModalOpen(true);
    setSelectedStudentIds([]);
    try {
      const { data } = await api.get('/students', { params: { limit: 100 } });
      setAllStudents(data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleAssignStudents = async () => {
    if (!classDetail || selectedStudentIds.length === 0) return;
    setAssigningStudents(true);
    try {
      const { data } = await api.post(`/classes/${classDetail._id}/assign-students`, {
        studentIds: selectedStudentIds,
      });
      toast.success(data.message);
      setAssignModalOpen(false);
      openClassDetail(classDetail._id);
      loadClasses();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAssigningStudents(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/classes/${deleteTarget._id}`);
      toast.success('Class deleted successfully.');
      setDeleteTarget(null);
      loadClasses();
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
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Classes & Schedules
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage sections, room allocations, class advisors, and timetables
            </p>
          </div>
          {isAdmin && (
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <Plus className="h-4 w-4" />
              Create Class
            </button>
          )}
        </div>

        <div className="relative mt-4 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search class name, code, room..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10"
          />
        </div>
      </div>

      {loading ? (
        <CardGridSkeleton count={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadClasses} />
      ) : classes.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No classes configured"
          description="Create classes and assign teachers and students to organize your school."
          action={
            isAdmin && (
              <button type="button" onClick={openCreateModal} className="btn-primary">
                <Plus className="h-4 w-4" />
                Create First Class
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {classes.map((cls) => (
            <div key={cls._id} className="glass-card-hover flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="rounded-md bg-violet-500/15 px-2 py-0.5 font-mono text-xs font-bold text-violet-600 dark:text-violet-300">
                      {cls.classCode}
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                      {cls.className} — Section {cls.section}
                    </h3>
                  </div>
                  <span className="rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-white/5 dark:text-slate-300">
                    {cls.academicYear}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50/90 p-3 text-xs dark:bg-white/[0.03]">
                  <div>
                    <p className="text-slate-400">Enrolled Students</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      <Users className="h-4 w-4 text-violet-500" />
                      {cls.studentCount} / {cls.capacity || 40}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Room & Sessions</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      <MapPin className="h-4 w-4 text-indigo-500" />
                      {cls.roomNumber}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Class Teacher
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                    {cls.classTeacher?.fullName || 'Not assigned yet'}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-3.5 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => openClassDetail(cls._id)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Details & Schedule
                </button>
                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(cls)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-500/15 hover:text-indigo-500"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cls)}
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

      {/* Create/Edit Class Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingClass ? 'Edit Class' : 'Create New Class'}
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Class Name *
              </label>
              <input
                type="text"
                placeholder="Grade 10"
                className="input-field"
                {...register('className', { required: 'Class name is required' })}
              />
              {errors.className && (
                <p className="mt-1 text-xs text-rose-500">{errors.className.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Class Code *
              </label>
              <input
                type="text"
                placeholder="G10-C"
                className="input-field uppercase"
                {...register('classCode', { required: 'Class code is required' })}
              />
              {errors.classCode && (
                <p className="mt-1 text-xs text-rose-500">{errors.classCode.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Section *
              </label>
              <input
                type="text"
                placeholder="A"
                className="input-field uppercase"
                {...register('section', { required: 'Section is required' })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Room Number *
              </label>
              <input
                type="text"
                placeholder="Room 204"
                className="input-field"
                {...register('roomNumber', { required: 'Room number is required' })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Academic Year *
              </label>
              <input
                type="text"
                placeholder="2026-2027"
                className="input-field"
                {...register('academicYear', { required: 'Academic year is required' })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Capacity
              </label>
              <input type="number" min={1} className="input-field" {...register('capacity')} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Class Teacher
              </label>
              <select className="input-field" {...register('classTeacher')}>
                <option value="">Unassigned</option>
                {teachers.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.fullName} ({t.subject})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-500">
              Assigned Subject Teachers
            </label>
            <div className="grid max-h-36 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-slate-200 p-3 dark:border-white/10 sm:grid-cols-2">
              {teachers.map((t) => (
                <label key={t._id} className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={assignedTeacherIds.includes(t._id)}
                    onChange={() => toggleTeacherAssignment(t._id)}
                    className="rounded border-slate-300 text-violet-600"
                  />
                  <span className="truncate text-slate-700 dark:text-slate-200">
                    {t.fullName} ({t.subject})
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200/70 pt-4 dark:border-white/10">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Saving...' : editingClass ? 'Save Changes' : 'Create Class'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Class Details, Roster & Schedule Modal */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={
          classDetail
            ? `${classDetail.className} - Section ${classDetail.section} (${classDetail.classCode})`
            : 'Class Details'
        }
        subtitle={
          classDetail
            ? `${classDetail.roomNumber} • Academic Year ${classDetail.academicYear}`
            : ''
        }
        size="xl"
      >
        {detailLoading || !classDetail ? (
          <div className="py-10 text-center text-sm text-slate-400">Loading class details...</div>
        ) : (
          <div className="space-y-6">
            {/* Enrolled Students */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Enrolled Students ({classDetail.studentCount})
                </h4>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={openAssignStudentsModal}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Assign Students
                  </button>
                )}
              </div>
              {classDetail.students?.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-400 dark:border-white/10">
                  No students enrolled in this class yet.
                </p>
              ) : (
                <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                  {classDetail.students.map((stu) => (
                    <div
                      key={stu._id}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 p-2.5 dark:border-white/10"
                    >
                      <div className="flex items-center gap-2.5">
                        <Avatar src={stu.profileImage} name={stu.fullName} size="sm" />
                        <div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            {stu.fullName}
                          </p>
                          <p className="font-mono text-[11px] text-violet-500">{stu.studentId}</p>
                        </div>
                      </div>
                      <StatusBadge status={stu.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Class Schedule */}
            <div className="border-t border-slate-200/70 pt-5 dark:border-white/10">
              <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Clock className="h-4 w-4 text-violet-500" />
                Weekly Class Schedule
              </h4>

              {(classDetail.schedule || []).length === 0 ? (
                <p className="mb-4 text-xs text-slate-400">No timetable slots added yet.</p>
              ) : (
                <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {classDetail.schedule.map((slot, idx) => (
                    <div
                      key={slot._id || idx}
                      className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-white/[0.03]"
                    >
                      <div>
                        <p className="text-xs font-bold text-violet-500">
                          {slot.day} • {slot.startTime} - {slot.endTime}
                        </p>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {slot.subject}
                        </p>
                        <p className="text-xs text-slate-500">
                          {slot.teacher?.fullName || 'TBD'}
                        </p>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleRemoveScheduleSlot(idx)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {isAdmin && (
                <form
                  onSubmit={handleAddScheduleSlot}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200/80 p-3 dark:border-white/10 sm:grid-cols-6"
                >
                  <select
                    value={scheduleSlot.day}
                    onChange={(e) => setScheduleSlot((s) => ({ ...s, day: e.target.value }))}
                    className="input-field py-2 text-xs"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={scheduleSlot.startTime}
                    onChange={(e) => setScheduleSlot((s) => ({ ...s, startTime: e.target.value }))}
                    className="input-field py-2 text-xs"
                  />
                  <input
                    type="time"
                    value={scheduleSlot.endTime}
                    onChange={(e) => setScheduleSlot((s) => ({ ...s, endTime: e.target.value }))}
                    className="input-field py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Subject"
                    value={scheduleSlot.subject}
                    onChange={(e) => setScheduleSlot((s) => ({ ...s, subject: e.target.value }))}
                    className="input-field py-2 text-xs"
                    required
                  />
                  <select
                    value={scheduleSlot.teacher}
                    onChange={(e) => setScheduleSlot((s) => ({ ...s, teacher: e.target.value }))}
                    className="input-field py-2 text-xs"
                  >
                    <option value="">Teacher...</option>
                    {teachers.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.fullName}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={savingSchedule}
                    className="btn-primary py-2 text-xs"
                  >
                    {savingSchedule ? '...' : '+ Add Slot'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Assign Students Modal */}
      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Assign Students to Class"
        subtitle={`Transfer selected students into ${classDetail?.className || ''} - ${classDetail?.section || ''}`}
        size="md"
      >
        <div className="space-y-4">
          <div className="max-h-64 divide-y divide-slate-200/70 overflow-y-auto rounded-xl border border-slate-200 dark:divide-white/10 dark:border-white/10">
            {allStudents.map((stu) => (
              <label
                key={stu._id}
                className="flex cursor-pointer items-center justify-between px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedStudentIds.includes(stu._id)}
                    onChange={() =>
                      setSelectedStudentIds((prev) =>
                        prev.includes(stu._id)
                          ? prev.filter((id) => id !== stu._id)
                          : [...prev, stu._id]
                      )
                    }
                    className="rounded border-slate-300 text-violet-600"
                  />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{stu.fullName}</p>
                    <p className="text-xs text-slate-400">
                      {stu.studentId} • Current:{' '}
                      {stu.classId ? `${stu.classId.className}-${stu.classId.section}` : 'None'}
                    </p>
                  </div>
                </div>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={assigningStudents || selectedStudentIds.length === 0}
              onClick={handleAssignStudents}
              className="btn-primary"
            >
              {assigningStudents
                ? 'Assigning...'
                : `Assign ${selectedStudentIds.length} Student(s)`}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Class"
        message={`Delete ${deleteTarget?.className} - ${deleteTarget?.section} (${deleteTarget?.classCode})? Classes with enrolled students must be cleared first.`}
      />
    </div>
  );
};

export default ClassesPage;
