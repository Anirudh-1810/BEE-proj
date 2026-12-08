import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  MessageCircle,
  PackageCheck,
  Plus,
  Truck,
  XCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/formatters';
import Spinner from '../components/Spinner';
import ShipmentModal from '../components/ShipmentModal';

const statusBadge = {
  Ordered: 'bg-amber-100 text-amber-800',
  Received: 'bg-emerald-100 text-emerald-700',
  Cancelled: 'bg-slate-200 text-slate-700',
};

const buildWhatsappUrl = (shipment) => {
  const number = String(shipment.vendor?.whatsappNumber || '').replace(/[^\d]/g, '');
  if (!number) return '#';
  const productName = shipment.product?.name || 'Product';
  const sku = shipment.product?.sku || '';
  const message =
    `Hello ${shipment.vendor?.contactPerson || shipment.vendor?.name || ''},\n` +
    `We would like to place a restock shipment order:\n` +
    `• Product: ${productName}${sku ? ` (${sku})` : ''}\n` +
    `• Quantity: ${shipment.quantityOrdered} units` +
    (shipment.notes ? `\n• Notes: ${shipment.notes}` : '');
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
};

const ShipmentsPage = () => {
  const toast = useToast();
  const location = useLocation();

  const [shipments, setShipments] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    ordered: 0,
    received: 0,
    cancelled: 0,
    pendingUnits: 0,
  });
  const [products, setProducts] = useState([]);
  const [vendors, setVendors] = useState([]);

  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [initialVendorId, setInitialVendorId] = useState('');

  useEffect(() => {
    if (location.state?.vendorId) {
      setInitialVendorId(location.state.vendorId);
      setModalOpen(true);
    }
  }, [location.state]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;

      const [shipmentsRes, productsRes, vendorsRes] = await Promise.all([
        api.get('/shipments', { params }),
        api.get('/products', { params: { limit: 100 } }),
        api.get('/vendors'),
      ]);

      setShipments(shipmentsRes.data.shipments || []);
      setSummary(
        shipmentsRes.data.summary || {
          total: 0,
          ordered: 0,
          received: 0,
          cancelled: 0,
          pendingUnits: 0,
        }
      );
      setProducts(productsRes.data.products || []);
      setVendors(vendorsRes.data.vendors || []);
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to load shipment orders');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleReceive = async (shipment) => {
    if (busyId === shipment._id) return;
    setBusyId(shipment._id);
    try {
      const { data } = await api.put(`/shipments/${shipment._id}/receive`);
      toast.success(
        data.message ||
          `Received ${shipment.quantityOrdered} units and updated inventory stock`
      );
      fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to mark shipment received'));
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (shipment) => {
    if (busyId === shipment._id) return;
    setBusyId(shipment._id);
    try {
      await api.put(`/shipments/${shipment._id}/cancel`);
      toast.info('Shipment order cancelled');
      fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to cancel shipment order'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Shipment Restock Ordering
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Place vendor restock orders, dispatch via WhatsApp, and receive stock directly into inventory
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setInitialVendorId('');
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Restock Order
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Total Shipment Orders</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Truck className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.total}</p>
          <p className="mt-1 text-xs text-slate-400">All restock purchase orders</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Pending Arrival</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-700">{summary.ordered}</p>
          <p className="mt-1 text-xs text-slate-400">
            {summary.pendingUnits} units awaiting delivery
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Received Shipments</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <PackageCheck className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{summary.received}</p>
          <p className="mt-1 text-xs text-slate-400">Added to live inventory & logs</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-sm font-medium text-slate-700">Filter Shipment Orders</p>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter shipments by status"
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-48"
        >
          <option value="">All Statuses</option>
          <option value="Ordered">Ordered</option>
          <option value="Received">Received</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Shipments Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex min-h-[280px] items-center justify-center">
            <Spinner size="lg" label="Loading shipment orders..." />
          </div>
        ) : shipments.length === 0 ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center px-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Truck className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              No shipment orders found
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {statusFilter
                ? 'Try clearing the status filter.'
                : 'Create your first restock shipment order to notify a vendor and track delivery.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Vendor</th>
                  <th className="px-5 py-3.5 text-center">Qty Ordered</th>
                  <th className="px-5 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5">Notes & Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {shipments.map((shipment) => {
                  const isBusy = busyId === shipment._id;
                  const isOrdered = shipment.status === 'Ordered';
                  return (
                    <tr key={shipment._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {shipment.product?.name || 'Removed Product'}
                        </p>
                        <p className="text-xs font-mono text-slate-400">
                          {shipment.product?.sku || '—'} • Current Stock:{' '}
                          {shipment.product?.quantity ?? '—'}
                        </p>
                      </td>

                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-800">
                          {shipment.vendor?.name || 'Removed Vendor'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {shipment.vendor?.email || '—'}
                        </p>
                      </td>

                      <td className="px-5 py-3.5 text-center font-bold text-slate-900">
                        +{shipment.quantityOrdered}
                      </td>

                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            statusBadge[shipment.status] || statusBadge.Ordered
                          }`}
                        >
                          {shipment.status}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <p className="text-xs text-slate-600">
                          {shipment.notes || '—'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Ordered {formatDateTime(shipment.createdAt)}
                        </p>
                      </td>

                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {shipment.vendor?.whatsappNumber && (
                            <a
                              href={buildWhatsappUrl(shipment)}
                              target="_blank"
                              rel="noreferrer"
                              title="Send order message on WhatsApp"
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition-colors"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                          )}

                          {isOrdered && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleReceive(shipment)}
                                disabled={isBusy}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {isBusy ? 'Saving...' : 'Mark Received'}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleCancel(shipment)}
                                disabled={isBusy}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition-colors"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ShipmentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        products={products}
        vendors={vendors}
        initialVendorId={initialVendorId}
        onCreated={fetchData}
      />
    </div>
  );
};

export default ShipmentsPage;
