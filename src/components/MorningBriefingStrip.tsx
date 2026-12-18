import type { BriefingMetrics } from '../lib/metrics';

interface MorningBriefingStripProps {
  metrics: BriefingMetrics;
}

const STAGE_COLORS = [
  'bg-slate-400',
  'bg-cyan-400',
  'bg-cyan-300',
  'bg-emerald-400',
  'bg-emerald-300',
];

export function MorningBriefingStrip({ metrics }: MorningBriefingStripProps) {
  const items = [
    { label: 'Scanned', value: metrics.scanned, total: metrics.totals.scanned, accent: 'text-slate-100' },
    { label: 'Eligible', value: metrics.eligible, total: metrics.totals.eligible, accent: 'text-cyan-300' },
    { label: 'Applied', value: metrics.applied, total: metrics.totals.applied, accent: 'text-slate-100' },
    { label: 'Replies', value: metrics.replies, total: metrics.totals.replies, accent: 'text-emerald-300' },
    { label: 'Interviews', value: metrics.interviews, total: metrics.totals.interviews, accent: 'text-emerald-400' },
  ];

  return (
    <section
      aria-label="Morning briefing last 24 hours"
      className="print:hidden border-b border-slate-800/80 bg-[#0c1220]"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10 lg:px-8">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 sm:gap-x-8">
          <span className="text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
            Last 24h
          </span>
          {items.map((item) => (
            <div
              key={item.label}
              className="flex items-baseline gap-2"
              title={`${item.value} in last 24h (${item.total} all-time)`}
            >
              <span
                data-testid={`metric-${item.label.toLowerCase()}`}
                className={`font-mono text-lg font-semibold tabular-nums leading-none ${item.accent}`}
              >
                {item.value}
              </span>
              <span className="text-xs text-slate-400">{item.label}</span>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-1.5 lg:w-[540px] shrink-0">
          <div className="grid grid-cols-5 gap-2 sm:gap-3" aria-label="24-hour funnel bar">
            {metrics.funnel.map((stage, idx) => (
              <div key={stage.label} className="flex flex-col gap-1 min-w-0">
                <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
                  <div
                    className={`h-full transition-all duration-200 ${STAGE_COLORS[idx]}`}
                    style={{
                      width: stage.count === 0 ? '0%' : `${Math.max(stage.pctOfTop, 10)}%`,
                    }}
                  />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 text-[10px] sm:text-[11px] leading-tight">
                  <span className="text-slate-400 whitespace-nowrap">{stage.label}</span>
                  <span className="font-mono tabular-nums text-slate-300">
                    {stage.pctOfTop}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
