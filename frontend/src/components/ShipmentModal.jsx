import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useToast } from '../context/ToastContext';
import Spinner from './Spinner';

const ShipmentModal = ({
  isOpen,
  onClose,
  products,
  vendors,
  initialVendorId = '',
  onCreated,
}) => {
  const toast = useToast();

  const [productId, setProductId] = useState('');
  const [vendorId, setVendorId] = useState('');
  const [quantityOrdered, setQuantityOrdered] = useState('10');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setProductId(products[0]?._id || '');
    setVendorId(initialVendorId || vendors[0]?._id || '');
    setQuantityOrdered('10');
    setNotes('');
    setError('');
  }, [isOpen, products, vendors, initialVendorId]);

  if (!isOpen) return null;

  const selectedProduct = products.find((p) => p._id === productId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!productId) {
      setError('Please select a product.');
      return;
    }
    if (!vendorId) {
      setError('Please select a vendor.');
      return;
    }
    const qty = Math.floor(Number(quantityOrdered));
    if (!qty || qty < 1) {
      setError('Quantity ordered must be at least 1.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await api.post('/shipments', {
        product: productId,
        vendor: vendorId,
        quantityOrdered: qty,
        notes: notes.trim(),
      });
      toast.success('Restock shipment order created');
      onCreated();
      onClose();
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to create shipment order');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Create Restock Shipment Order
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Product to Restock *
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {products.length === 0 ? (
                <option value="">No products available</option>
              ) : (
                products.map((prod) => (
                  <option key={prod._id} value={prod._id}>
                    {prod.name} ({prod.sku}) — Stock: {prod.quantity}
                  </option>
                ))
              )}
            </select>
            {selectedProduct && (
              <p className="mt-1 text-xs text-slate-500">
                Current stock:{' '}
                <span
                  className={`font-semibold ${
                    selectedProduct.isLowStock ? 'text-rose-600' : 'text-slate-800'
                  }`}
                >
                  {selectedProduct.quantity} units
                </span>{' '}
                (Low stock threshold: {selectedProduct.lowStockThreshold})
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Vendor / Supplier *
            </label>
            <select
              value={vendorId}
              onChange={(e) => setVendorId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {vendors.length === 0 ? (
                <option value="">No vendors available — add one first</option>
              ) : (
                vendors.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name} ({v.categorySupplied})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Quantity Ordered *
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={quantityOrdered}
              onChange={(e) => setQuantityOrdered(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Order Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Urgent restock for weekend demand..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || products.length === 0 || vendors.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Spinner size="sm" />
                  <span>Creating...</span>
                </>
              ) : (
                'Create Shipment Order'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ShipmentModal;
