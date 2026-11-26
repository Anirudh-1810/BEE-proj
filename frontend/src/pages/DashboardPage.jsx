import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  DollarSign,
  Package,
  RefreshCw,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';
import { formatCurrency, formatRelativeTime } from '../utils/formatters';

const DashboardPage = () => {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalStockUnits: 0,
    totalValuation: 0,
    lowStockCount: 0,
  });
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const toast = useToast();

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, logsRes] = await Promise.all([
        api.get('/products/stats'),
        api.get('/logs?limit=8'),
      ]);

      setStats(statsRes.data.stats);
      setLowStockProducts(statsRes.data.lowStockProducts || []);
      setRecentLogs(logsRes.data.logs || []);
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to load dashboard data');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" label="Loading inventory overview..." />
      </div>
    );
  }

  const kpiCards = [
    {
      label: 'Total Products',
      value: stats.totalProducts.toLocaleString(),
      sublabel: 'Unique SKUs tracked',
      icon: Package,
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Stock Units',
      value: stats.totalStockUnits.toLocaleString(),
      sublabel: 'Units across all categories',
      icon: Boxes,
      iconBg: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Total Valuation',
      value: formatCurrency(stats.totalValuation),
      sublabel: 'Sum of quantity × unit price',
      icon: DollarSign,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Low Stock Alerts',
      value: stats.lowStockCount.toLocaleString(),
      sublabel: 'At or below threshold',
      icon: AlertTriangle,
      iconBg:
        stats.lowStockCount > 0
          ? 'bg-rose-50 text-rose-600'
          : 'bg-slate-100 text-slate-500',
      highlight: stats.lowStockCount > 0,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inventory Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time stock valuation, low-stock warnings, and recent warehouse activity
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchDashboardData}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            Manage Inventory
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border bg-white p-5 shadow-sm ${
                card.highlight ? 'border-rose-200' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.iconBg}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p
                className={`mt-3 text-2xl font-bold tracking-tight ${
                  card.highlight ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{card.sublabel}</p>
            </div>
          );
        })}
      </div>

      {/* Main Content Grid: Low-Stock Warning Table + Recent Activity Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Low Stock Table */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-5 w-5 text-rose-500" />
              <h2 className="text-base font-semibold text-slate-900">
                Low Stock Warnings
              </h2>
            </div>
            <Link
              to="/products"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
            >
              View all products
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-slate-500">
              All products are above their low-stock thresholds.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Product</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3 text-right">Stock</th>
                    <th className="px-5 py-3 text-right">Threshold</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {lowStockProducts.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900">{item.name}</div>
                        <div className="text-xs font-mono text-slate-400">
                          {item.sku}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{item.category}</td>
                      <td className="px-5 py-3.5 text-right font-semibold text-rose-600">
                        {item.quantity}
                      </td>
                      <td className="px-5 py-3.5 text-right text-slate-500">
                        {item.lowStockThreshold}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            item.quantity === 0
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.quantity === 0 ? 'Out of Stock' : 'Low Stock'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Stock Activity Feed */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Recent Stock Activity
            </h2>
            <Link
              to="/logs"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
            >
              Full log
            </Link>
          </div>

          {recentLogs.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-slate-500">
              No stock movements recorded yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentLogs.map((log) => {
                const isIncoming = log.type === 'IN';
                return (
                  <li key={log._id} className="flex items-start gap-3.5 px-5 py-3.5">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        isIncoming
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-rose-50 text-rose-600'
                      }`}
                    >
                      {isIncoming ? (
                        <ArrowUpRight className="h-4 w-4" />
                      ) : (
                        <ArrowDownRight className="h-4 w-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {log.product?.name || 'Removed Product'}
                        </p>
                        <span
                          className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${
                            isIncoming
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {isIncoming ? '+' : '-'}
                          {log.quantityChanged}
                        </span>
                      </div>
                      {log.note && (
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {log.note}
                        </p>
                      )}
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                        <span>By {log.user?.name || 'System'}</span>
                        <span>•</span>
                        <span>{formatRelativeTime(log.timestamp)}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default DashboardPage;
