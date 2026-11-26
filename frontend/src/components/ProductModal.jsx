import { useEffect, useState } from 'react';
import { ImagePlus, UploadCloud, X } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useToast } from '../context/ToastContext';
import { resolveImageUrl } from '../utils/formatters';
import Spinner from './Spinner';

const INITIAL_FORM = {
  name: '',
  sku: '',
  category: '',
  quantity: '0',
  price: '',
  lowStockThreshold: '5',
  note: '',
};

const ProductModal = ({ isOpen, onClose, product, onSaved }) => {
  const isEditing = Boolean(product);
  const toast = useToast();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (product) {
      setFormData({
        name: product.name || '',
        sku: product.sku || '',
        category: product.category || '',
        quantity: String(product.quantity ?? 0),
        price: String(product.price ?? ''),
        lowStockThreshold: String(product.lowStockThreshold ?? 5),
        note: '',
      });
      setPreviewUrl(resolveImageUrl(product.imageUrl));
    } else {
      setFormData(INITIAL_FORM);
      setPreviewUrl('');
    }
    setImageFile(null);
    setUploadProgress(0);
    setError('');
  }, [isOpen, product]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setError('');
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      setError('Please select a JPEG, PNG, WebP, or GIF image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be 5MB or less.');
      return;
    }

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    setError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const validate = () => {
    if (!formData.name.trim()) return 'Product name is required.';
    if (!formData.sku.trim()) return 'SKU is required.';
    if (!formData.category.trim()) return 'Category is required.';
    if (formData.quantity === '' || Number(formData.quantity) < 0) {
      return 'Quantity must be 0 or greater.';
    }
    if (formData.price === '' || Number(formData.price) < 0) {
      return 'Price must be 0 or greater.';
    }
    if (formData.lowStockThreshold !== '' && Number(formData.lowStockThreshold) < 0) {
      return 'Low stock threshold must be 0 or greater.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    const payload = new FormData();
    payload.append('name', formData.name.trim());
    payload.append('sku', formData.sku.trim().toUpperCase());
    payload.append('category', formData.category.trim());
    payload.append('quantity', String(Math.floor(Number(formData.quantity))));
    payload.append('price', String(Number(formData.price)));
    payload.append(
      'lowStockThreshold',
      String(Math.floor(Number(formData.lowStockThreshold || 5)))
    );

    if (formData.note.trim()) {
      payload.append('note', formData.note.trim());
    }

    if (imageFile) {
      payload.append('image', imageFile);
    }

    setSubmitting(true);
    setUploadProgress(0);
    setError('');

    try {
      const config = {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setUploadProgress(percent);
          }
        },
      };

      if (isEditing) {
        await api.put(`/products/${product._id}`, payload, config);
        toast.success('Product updated successfully');
      } else {
        await api.post('/products', payload, config);
        toast.success('Product created successfully');
      }

      onSaved();
      onClose();
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to save product');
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
            {isEditing ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
              {error}
            </div>
          )}

          {/* Image Upload & Preview */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Product Image
            </label>
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Product preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus className="h-7 w-7 text-slate-300" />
                )}
              </div>

              <label className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 text-center hover:border-indigo-400 hover:bg-indigo-50/30 transition-colors">
                <UploadCloud className="h-5 w-5 text-indigo-500" />
                <span className="mt-1 text-xs font-medium text-slate-700">
                  {imageFile ? imageFile.name : 'Click to upload image (PNG, JPG, WebP)'}
                </span>
                <span className="text-[11px] text-slate-400">Max size 5MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Product Name *
              </label>
              <input
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                placeholder='e.g. MacBook Pro 14"'
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                SKU *
              </label>
              <input
                name="sku"
                type="text"
                value={formData.sku}
                onChange={handleChange}
                placeholder="ELEC-MBP-01"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono uppercase focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Category *
              </label>
              <input
                name="category"
                type="text"
                value={formData.category}
                onChange={handleChange}
                placeholder="Electronics"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Quantity *
              </label>
              <input
                name="quantity"
                type="number"
                min="0"
                step="1"
                value={formData.quantity}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Unit Price ($) *
              </label>
              <input
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={formData.price}
                onChange={handleChange}
                placeholder="99.99"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Low Stock Threshold
              </label>
              <input
                name="lowStockThreshold"
                type="number"
                min="0"
                step="1"
                value={formData.lowStockThreshold}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Stock Log Note
              </label>
              <input
                name="note"
                type="text"
                value={formData.note}
                onChange={handleChange}
                placeholder={
                  isEditing ? 'Reason for stock change' : 'Initial shipment note'
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Upload Progress Bar */}
          {submitting && uploadProgress > 0 && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-600">
                <span>Uploading...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-indigo-600 transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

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
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Spinner size="sm" />
                  <span>Saving...</span>
                </>
              ) : isEditing ? (
                'Save Changes'
              ) : (
                'Create Product'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductModal;
