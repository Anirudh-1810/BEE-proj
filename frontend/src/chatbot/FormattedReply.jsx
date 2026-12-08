import { BarChart3 } from 'lucide-react';

const renderInlineTokens = (line) => {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[11px] text-slate-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
};

export const InlineChatChart = ({ chart }) => {
  if (!chart?.items?.length) return null;
  const maxValue = Math.max(...chart.items.map((item) => Number(item.value) || 0), 1);

  return (
    <div className="mt-2.5 rounded-xl border border-slate-200 bg-white p-3">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
        <BarChart3 className="h-3.5 w-3.5 text-indigo-600" />
        <span>{chart.title}</span>
      </div>
      <div className="space-y-2">
        {chart.items.map((item) => {
          const pct = Math.max(4, Math.round(((Number(item.value) || 0) / maxValue) * 100));
          return (
            <div key={item.label}>
              <div className="mb-0.5 flex items-center justify-between gap-2 text-[11px]">
                <span className="truncate font-medium text-slate-700">{item.label}</span>
                <span className="shrink-0 font-semibold text-slate-900">
                  {chart.type === 'bar' ? `${item.value} units` : item.subValue}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${
                    chart.type === 'profit' ? 'bg-emerald-500' : 'bg-indigo-500'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const FormattedReply = ({ text }) => {
  const lines = String(text || '').split('\n');
  return (
    <div className="space-y-1 text-xs leading-relaxed text-slate-700">
      {lines.map((line, idx) => {
        if (!line.trim()) {
          return <div key={idx} className="h-1" />;
        }
        return <p key={idx}>{renderInlineTokens(line)}</p>;
      })}
    </div>
  );
};

export default FormattedReply;
