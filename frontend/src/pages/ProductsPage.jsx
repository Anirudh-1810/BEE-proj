import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Minus,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, resolveImageUrl } from '../utils/formatters';
import Spinner from '../components/Spinner';
import ProductModal from '../components/ProductModal';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';

const PAGE_LIMIT = 8;

const ProductsPage = () => {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    pages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adjustingId, setAdjustingId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce search input to reduce unnecessary API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page: currentPage,
        limit: PAGE_LIMIT,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (selectedCategory) params.category = selectedCategory;

      const { data } = await api.get('/products', { params });
      setProducts(data.products || []);
      setCategories(data.categories || []);
      setPagination(
        data.pagination || {
          total: 0,
          page: currentPage,
          limit: PAGE_LIMIT,
          pages: 1,
        }
      );
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to fetch products');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, selectedCategory, toast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleCategoryChange = (e) => {
    setSelectedCategory(e.target.value);
    setCurrentPage(1);
  };

  const handleQuickAdjust = async (product, delta) => {
    const nextQty = product.quantity + delta;
    if (nextQty < 0 || adjustingId === product._id) return;

    setAdjustingId(product._id);
    try {
      const note =
        delta > 0 ? 'Quick stock increment (+1)' : 'Quick stock decrement (-1)';
      const { data } = await api.put(`/products/${product._id}`, {
        quantity: nextQty,
        note,
      });

      setProducts((prev) =>
        prev.map((item) => (item._id === product._id ? data.product : item))
      );
      toast.success(
        `${product.name}: stock ${delta > 0 ? 'increased' : 'decreased'} to ${nextQty}`
      );
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update stock'));
    } finally {
      setAdjustingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget._id}`);
      toast.success(`Deleted ${deleteTarget.name}`);
      setDeleteTarget(null);

      if (products.length === 1 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1);
      } else {
        fetchProducts();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete product'));
    } finally {
      setDeleting(false);
    }
  };

  const openAddModal = () => {
    if (!isAdmin) return;
    setEditingProduct(null);
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    if (!isAdmin) return;
    setEditingProduct(product);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inventory Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? 'Search, filter, adjust stock levels, and manage product catalog'
              : 'Search, filter, and adjust product stock levels'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by product name, SKU, or category..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="sm:w-56">
          <select
            value={selectedCategory}
            onChange={handleCategoryChange}
            aria-label="Filter by category"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Products Card Grid */}
      {loading ? (
        <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">
          <Spinner size="lg" label="Loading products..." />
        </div>
      ) : products.length === 0 ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 text-center shadow-sm">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Package className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">
            No products found
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {debouncedSearch || selectedCategory
              ? 'Try clearing your search or category filter.'
              : isAdmin
                ? 'Get started by adding your first inventory product.'
                : 'No inventory products are currently available.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => {
            const isBusy = adjustingId === product._id;
            const imgSrc = resolveImageUrl(product.imageUrl);
            const stockBadge =
              product.quantity === 0
                ? { label: 'Out of Stock', classes: 'bg-rose-100 text-rose-700 border-rose-200' }
                : product.isLowStock
                  ? { label: 'Low Stock', classes: 'bg-amber-100 text-amber-800 border-amber-200' }
                  : { label: 'In Stock', classes: 'bg-emerald-100 text-emerald-700 border-emerald-200' };

            return (
              <article
                key={product._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                {/* Product Image & Badges */}
                <div className="relative h-40 w-full overflow-hidden border-b border-slate-100 bg-slate-50">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-300">
                      <Package className="h-12 w-12" />
                    </div>
                  )}

                  <span className="absolute left-3 top-3 inline-flex rounded-lg border border-slate-200/80 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur-sm">
                    {product.category}
                  </span>

                  <span
                    className={`absolute right-3 top-3 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shadow-sm ${stockBadge.classes}`}
                  >
                    {stockBadge.label}
                  </span>
                </div>

                {/* Card Details */}
                <div className="flex flex-1 flex-col p-4">
                  <div className="mb-3">
                    <h3 className="line-clamp-2 text-base font-semibold text-slate-900">
                      {product.name}
                    </h3>
                    <p className="mt-1 font-mono text-xs text-slate-500">{product.sku}</p>
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        Unit Price
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-slate-900">
                        {formatCurrency(product.price)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        In Stock
                      </p>
                      <p
                        className={`mt-0.5 text-sm font-bold ${
                          product.isLowStock ? 'text-rose-600' : 'text-slate-900'
                        }`}
                      >
                        {product.quantity} units
                      </p>
                    </div>
                  </div>

                  <p className="mt-2.5 text-[11px] text-slate-400">
                    Added by {product.createdBy?.name || 'System'} • Alert at ≤{' '}
                    {product.lowStockThreshold}
                  </p>
                </div>

                {/* Card Footer: Quick Stock Adjust & Admin Actions */}
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleQuickAdjust(product, -1)}
                      disabled={isBusy || product.quantity <= 0}
                      title="Decrease stock by 1"
                      aria-label={`Decrease stock for ${product.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[2.25rem] text-center text-xs font-semibold text-slate-700">
                      {product.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQuickAdjust(product, 1)}
                      disabled={isBusy}
                      title="Increase stock by 1"
                      aria-label={`Increase stock for ${product.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(product)}
                        title="Edit product"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(product)}
                        title="Delete product"
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Footer */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          Showing page <span className="font-semibold text-slate-800">{pagination.page}</span>{' '}
          of <span className="font-semibold text-slate-800">{pagination.pages}</span> (
          {pagination.total} total {pagination.total === 1 ? 'product' : 'products'})
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={pagination.page <= 1 || loading}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>

          <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
            {pagination.page} / {pagination.pages}
          </span>

          <button
            type="button"
            onClick={() =>
              setCurrentPage((p) => Math.min(pagination.pages, p + 1))
            }
            disabled={pagination.page >= pagination.pages || loading}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Admin Add / Edit & Delete Modals */}
      {isAdmin && (
        <>
          <ProductModal
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
            product={editingProduct}
            onSaved={fetchProducts}
          />

          <ConfirmDeleteModal
            product={deleteTarget}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={handleDeleteConfirm}
            deleting={deleting}
          />
        </>
      )}
    </div>
  );
};

export default ProductsPage;
