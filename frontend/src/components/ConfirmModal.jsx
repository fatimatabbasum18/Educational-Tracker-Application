import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';

const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed? This action cannot be undone.',
  confirmText = 'Delete',
  loading = false,
}) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
    <div className="flex flex-col items-center text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-500">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
      <div className="mt-6 flex w-full gap-3">
        <button type="button" onClick={onClose} disabled={loading} className="btn-secondary flex-1">
          Cancel
        </button>
        <button type="button" onClick={onConfirm} disabled={loading} className="btn-danger flex-1">
          {loading ? 'Processing...' : confirmText}
        </button>
      </div>
    </div>
  </Modal>
);

export default ConfirmModal;
