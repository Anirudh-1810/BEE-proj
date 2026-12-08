import { AlertTriangle } from 'lucide-react';
import Spinner from './Spinner';

const ConfirmDeleteModal = ({
  product,
  isOpen,
  title = 'Delete Product',
  itemName,
  itemCode,
  confirmLabel = 'Delete Product',
  onCancel,
  onConfirm,
  deleting,
}) => {
  const open = isOpen ?? Boolean(product);
  if (!open) return null;

  const displayName = itemName ?? product?.name ?? 'this item';
  const displayCode = itemCode ?? product?.sku;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Are you sure you want to permanently remove{' '}
              <span className="font-semibold text-slate-900">{displayName}</span>
              {displayCode ? (
                <>
                  {' '}
                  (<span className="font-mono text-xs">{displayCode}</span>)
                </>
              ) : null}
              ? This action cannot be undone.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {deleting ? <Spinner size="sm" /> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDeleteModal;
