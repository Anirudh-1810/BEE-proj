import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BarChart3,
  Bot,
  DollarSign,
  Lightbulb,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';
import { formatCurrency } from '../utils/formatters';
import FormattedReply, { InlineChatChart } from './FormattedReply';

const QUICK_OWNER_PROMPTS = [
  'What is my most selling item?',
  'Show profit & sales charts',
  'Which items need restocking?',
  'Give me AI owner suggestions',
  'How do I use this website?',
];

const priorityBadge = {
  high: 'bg-rose-100 text-rose-700 border-rose-200',
  opportunity: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  info: 'bg-indigo-100 text-indigo-700 border-indigo-200',
};

const ChatbotDashboardPage = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [marginPercent, setMarginPercent] = useState(30);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [messages, setMessages] = useState(() => [
    {
      id: 'init',
      sender: 'bot',
      text:
        `Welcome, **${user?.name || 'Owner'}**! Ask me anything about your top-selling items, profit margins, restock plan, or how to navigate StockPulse.`,
      suggestions: QUICK_OWNER_PROMPTS,
      chart: null,
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef(null);

  const fetchInsights = useCallback(
    async (margin = marginPercent) => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/chatbot/insights', {
          params: { margin },
        });
        setInsights(data);
      } catch (err) {
        const msg = getErrorMessage(err, 'Failed to load AI owner insights');
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [marginPercent, toast]
  );

  useEffect(() => {
    fetchInsights(marginPercent);
  }, [fetchInsights, marginPercent]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const askAssistant = async (text) => {
    const trimmed = String(text || '').trim();
    if (!trimmed || sending) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: trimmed },
    ]);
    setChatInput('');
    setSending(true);

    try {
      const { data } = await api.post('/chatbot/message', {
        message: trimmed,
        marginPercent,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: data.reply,
          chart: data.chart || null,
          suggestions: data.suggestions || [],
        },
      ]);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Assistant request failed'));
    } finally {
      setSending(false);
    }
  };

  if (loading && !insights) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" label="Building AI owner dashboard & profit charts..." />
      </div>
    );
  }

  const summary = insights?.summary || {};
  const topSelling = insights?.topSellingByUnits || [];
  const categories = insights?.categoryBreakdown || [];
  const trend = insights?.movementTrend || [];
  const restockList = insights?.restockPriority || [];
  const suggestions = insights?.suggestions || [];

  const maxCategoryRevenue = Math.max(...categories.map((c) => c.revenue || 0), 1);
  const maxTopUnits = Math.max(...topSelling.map((p) => p.unitsSold || 0), 1);
  const maxTrendUnits = Math.max(
    ...trend.map((d) => Math.max(d.unitsIn || 0, d.unitsOut || 0)),
    1
  );

  return (
    <div className="space-y-6">
      {/* Header + Gross Margin Control */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Owner AI Suite
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold text-slate-900">
            AI Insights, Profit Charts & Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live best-sellers, estimated profit charts, restock forecasts, and interactive guidance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
            <div className="flex items-center justify-between gap-4 text-xs font-medium text-slate-600">
              <span>Assumed Gross Margin</span>
              <span className="font-bold text-indigo-600">{marginPercent}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="70"
              step="5"
              value={marginPercent}
              onChange={(e) => setMarginPercent(Number(e.target.value))}
              aria-label="Assumed Gross Margin Percentage"
              className="mt-1.5 h-1.5 w-44 cursor-pointer accent-indigo-600"
            />
          </div>

          <button
            type="button"
            onClick={() => fetchInsights(marginPercent)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Owner KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Sales Revenue (OUT)</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(summary.totalSalesRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {summary.totalUnitsSold || 0} units dispatched across logs
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Est. Profit ({marginPercent}% margin)
            </p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">
            {formatCurrency(summary.totalEstimatedProfit)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            +{formatCurrency(summary.potentialInventoryProfit)} potential in stock
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Most Selling Item</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 truncate text-lg font-bold text-slate-900">
            {summary.mostSellingProduct?.name || 'No sales yet'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {summary.mostSellingProduct
              ? `${summary.mostSellingProduct.unitsSold} units • ${formatCurrency(
                  summary.mostSellingProduct.revenue
                )}`
              : 'Record OUT stock logs to rank'}
          </p>
        </div>

        <div
          className={`rounded-2xl border bg-white p-5 shadow-sm ${
            (summary.outOfStockCount || 0) + (summary.lowStockCount || 0) > 0
              ? 'border-rose-200'
              : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Restock Urgency</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">
            {(summary.outOfStockCount || 0) + (summary.lowStockCount || 0)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {summary.outOfStockCount || 0} out of stock • {summary.lowStockCount || 0} low stock
          </p>
        </div>
      </div>

      {/* Charts + Chat Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 7 cols: Profit & Sales Charts */}
        <div className="space-y-6 xl:col-span-7">
          {/* Profit & Revenue by Category Chart */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Profit & Revenue by Category
                </h2>
                <p className="text-xs text-slate-500">
                  Indigo = Sales Revenue • Emerald = Est. Profit ({marginPercent}% margin)
                </p>
              </div>
              <BarChart3 className="h-5 w-5 text-indigo-600" />
            </div>

            {categories.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No category data available yet.
              </p>
            ) : (
              <div className="space-y-4">
                {categories.map((cat) => {
                  const revWidth = Math.round((cat.revenue / maxCategoryRevenue) * 100);
                  const profitWidth = Math.round(
                    (cat.estimatedProfit / maxCategoryRevenue) * 100
                  );
                  return (
                    <div key={cat.category} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-800">
                          {cat.category}{' '}
                          <span className="font-normal text-slate-400">
                            ({cat.productCount} SKUs • {cat.unitsSold} sold)
                          </span>
                        </span>
                        <span className="font-medium text-slate-700">
                          {formatCurrency(cat.revenue)} rev /{' '}
                          <span className="font-bold text-emerald-600">
                            {formatCurrency(cat.estimatedProfit)} profit
                          </span>
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                            style={{ width: `${Math.max(cat.revenue > 0 ? 4 : 0, revWidth)}%` }}
                          />
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                            style={{
                              width: `${Math.max(cat.estimatedProfit > 0 ? 4 : 0, profitWidth)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Top Selling Products Chart */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Most Selling Items
                </h2>
                <p className="text-xs text-slate-500">
                  Ranked by total units dispatched (`OUT` stock logs)
                </p>
              </div>
              <Link
                to="/products"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
              >
                View inventory
              </Link>
            </div>

            {topSelling.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No sales movements recorded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {topSelling.map((item, idx) => {
                  const widthPct = Math.max(6, Math.round((item.unitsSold / maxTopUnits) * 100));
                  return (
                    <div key={item.productId} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-slate-800">
                          {idx + 1}. {item.name}
                        </span>
                        <span className="shrink-0 text-slate-600">
                          <strong className="text-slate-900">{item.unitsSold} units</strong> •{' '}
                          {formatCurrency(item.estimatedProfit)} profit
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Daily Stock IN vs OUT Movement Chart (SVG) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Stock IN vs. Sales OUT Activity
                </h2>
                <p className="text-xs text-slate-500">
                  Emerald = Restocked (IN) • Rose = Sold/Dispatched (OUT)
                </p>
              </div>
            </div>

            {trend.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No movement history recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <div className="flex min-w-[360px] items-end justify-between gap-3 pt-4 pb-2 h-48 border-b border-slate-200">
                  {trend.map((day) => {
                    const inHeight = Math.round((day.unitsIn / maxTrendUnits) * 120);
                    const outHeight = Math.round((day.unitsOut / maxTrendUnits) * 120);
                    return (
                      <div
                        key={day.date}
                        className="flex flex-1 flex-col items-center gap-1.5"
                      >
                        <div className="flex items-end gap-1.5 h-32">
                          <div
                            title={`IN: ${day.unitsIn} units`}
                            className="w-4 rounded-t-md bg-emerald-500 transition-all"
                            style={{ height: `${Math.max(day.unitsIn > 0 ? 6 : 2, inHeight)}px` }}
                          />
                          <div
                            title={`OUT: ${day.unitsOut} units (${formatCurrency(day.revenue)})`}
                            className="w-4 rounded-t-md bg-rose-500 transition-all"
                            style={{ height: `${Math.max(day.unitsOut > 0 ? 6 : 2, outHeight)}px` }}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-slate-500">
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right 5 cols: AI Owner Suggestions + Interactive Chat */}
        <div className="space-y-6 xl:col-span-5">
          {/* AI Suggestions Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-amber-500" />
              <h2 className="text-base font-semibold text-slate-900">
                AI Owner Suggestions
              </h2>
            </div>

            <div className="space-y-3">
              {suggestions.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        priorityBadge[item.priority] || priorityBadge.info
                      }`}
                    >
                      {item.priority}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {item.detail}
                  </p>
                  {item.actionTo && (
                    <Link
                      to={item.actionTo}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Restock Priority List */}
          {restockList.length > 0 && (
            <section className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-slate-900">
                Recommended Restock Plan
              </h2>
              <div className="divide-y divide-slate-100">
                {restockList.slice(0, 5).map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{item.name}</p>
                      <p className="text-slate-400">
                        {item.quantity} left (min {item.lowStockThreshold})
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
                      Order +{item.suggestedReorderQty}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Embedded Chatbot */}
          <section className="flex h-[430px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-2.5 bg-slate-900 px-4 py-3 text-white">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Ask Owner Assistant</h2>
                <p className="text-[11px] text-slate-300">
                  Instant answers from live MongoDB data
                </p>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3.5">
              {messages.map((msg) =>
                msg.sender === 'user' ? (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-indigo-600 px-3.5 py-2 text-xs text-white">
                      {msg.text}
                    </div>
                  </div>
                ) : (
                  <div key={msg.id} className="rounded-2xl border border-slate-200 bg-white p-3">
                    <FormattedReply text={msg.text} />
                    {msg.chart && <InlineChatChart chart={msg.chart} />}
                    {msg.suggestions?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
                        {msg.suggestions.map((prompt) => (
                          <button
                            key={`${msg.id}-${prompt}`}
                            type="button"
                            onClick={() => askAssistant(prompt)}
                            disabled={sending}
                            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              )}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                askAssistant(chatInput);
              }}
              className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about profit, best sellers, or help..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || sending}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};

export default ChatbotDashboardPage;
