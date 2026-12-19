import React, { useRef, useState } from 'react';
import { ImageDown } from 'lucide-react';
import { AnalyticsSummary } from '../utils/analytics';
import { exportSvgElementAsPng } from '../utils/chartExport';

interface ChartsGridProps {
  summary: AnalyticsSummary;
  isDark: boolean;
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  filename: string;
  isDark: boolean;
  headerRight?: React.ReactNode;
  children: (svgRef: React.RefObject<SVGSVGElement | null>) => React.ReactNode;
}

const ChartCard: React.FC<ChartCardProps> = ({ title, subtitle, filename, isDark, headerRight, children }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {headerRight}
          <button
            type="button"
            onClick={() => exportSvgElementAsPng(svgRef.current, filename, isDark)}
            aria-label={`Export ${title} as PNG`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ImageDown className="h-3.5 w-3.5" aria-hidden="true" />
            PNG
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-x-auto">{children(svgRef)}</div>
    </div>
  );
};

export const ChartsGrid: React.FC<ChartsGridProps> = ({ summary, isDark }) => {
  const [trendMode, setTrendMode] = useState<'weekly' | 'monthly'>('weekly');
  const [timeDistMode, setTimeDistMode] = useState<'hour' | 'weekday'>('hour');

  const axisColor = isDark ? '#475569' : '#cbd5e1';
  const labelColor = isDark ? '#94a3b8' : '#64748b';

  const trendData = trendMode === 'weekly' ? summary.weeklyTrends : summary.monthlyTrends;
  const distData =
    timeDistMode === 'hour'
      ? summary.byHourOfDay.map((d) => ({ label: String(d.hour), minutes: d.minutes }))
      : summary.byDayOfWeek.map((d) => ({ label: d.label, minutes: d.minutes }));

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* 1. Focus Time Per Day (Bar) */}
      <ChartCard title="Focus Time Per Day" subtitle="Minutes per day (last 30 active days)" filename="focus-per-day.png" isDark={isDark}>
        {(svgRef) => {
          const data = summary.dailyFocus;
          if (data.length === 0) return <EmptyChart />;
          const w = 520;
          const h = 210;
          const pad = { top: 14, right: 12, bottom: 28, left: 36 };
          const maxVal = Math.max(10, ...data.map((d) => d.minutes));
          const innerW = w - pad.left - pad.right;
          const innerH = h - pad.top - pad.bottom;
          const barW = Math.max(4, innerW / data.length - 4);

          return (
            <svg ref={svgRef} viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Focus time per day bar chart">
              <line x1={pad.left} y1={pad.top + innerH} x2={w - pad.right} y2={pad.top + innerH} stroke={axisColor} />
              <text x={pad.left - 6} y={pad.top + 8} textAnchor="end" fontSize="10" fill={labelColor}>
                {maxVal}m
              </text>
              <text x={pad.left - 6} y={pad.top + innerH} textAnchor="end" fontSize="10" fill={labelColor}>
                0
              </text>
              {data.map((d, i) => {
                const bh = (d.minutes / maxVal) * innerH;
                const x = pad.left + i * (innerW / data.length) + 2;
                const y = pad.top + innerH - bh;
                return (
                  <g key={d.date}>
                    <rect x={x} y={y} width={barW} height={bh} rx={3} fill="#e11d48">
                      <title>{`${d.date}: ${d.minutes}m`}</title>
                    </rect>
                    {(i === 0 || i === data.length - 1 || i % Math.ceil(data.length / 5) === 0) && (
                      <text x={x + barW / 2} y={h - 8} textAnchor="middle" fontSize="9" fill={labelColor}>
                        {d.date.slice(5)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          );
        }}
      </ChartCard>

      {/* 2. Weekly & Monthly Trends (Line) */}
      <ChartCard
        title="Focus Trends"
        subtitle={trendMode === 'weekly' ? 'Minutes by week' : 'Minutes by month'}
        filename={`focus-trend-${trendMode}.png`}
        isDark={isDark}
        headerRight={
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTrendMode('weekly')}
              className={`rounded-md px-2 py-0.5 ${trendMode === 'weekly' ? 'bg-white text-slate-900 dark:bg-slate-700 dark:text-white' : 'text-slate-500'}`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => setTrendMode('monthly')}
              className={`rounded-md px-2 py-0.5 ${trendMode === 'monthly' ? 'bg-white text-slate-900 dark:bg-slate-700 dark:text-white' : 'text-slate-500'}`}
            >
              Monthly
            </button>
          </div>
        }
      >
        {(svgRef) => {
          if (trendData.length === 0) return <EmptyChart />;
          const w = 520;
          const h = 210;
          const pad = { top: 14, right: 16, bottom: 28, left: 36 };
          const maxVal = Math.max(10, ...trendData.map((d) => d.minutes));
          const innerW = w - pad.left - pad.right;
          const innerH = h - pad.top - pad.bottom;

          const points = trendData.map((d, i) => {
            const x = pad.left + (trendData.length === 1 ? innerW / 2 : (i / (trendData.length - 1)) * innerW);
            const y = pad.top + innerH - (d.minutes / maxVal) * innerH;
            return { x, y, ...d };
          });
          const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

          return (
            <svg ref={svgRef} viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Focus trends line chart">
              <line x1={pad.left} y1={pad.top + innerH} x2={w - pad.right} y2={pad.top + innerH} stroke={axisColor} />
              <text x={pad.left - 6} y={pad.top + 8} textAnchor="end" fontSize="10" fill={labelColor}>
                {maxVal}m
              </text>
              <path d={pathD} fill="none" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              {points.map((p, i) => (
                <g key={p.label}>
                  <circle cx={p.x} cy={p.y} r="4" fill="#0284c7">
                    <title>{`${p.label}: ${p.minutes}m`}</title>
                  </circle>
                  {(i === 0 || i === points.length - 1 || i % Math.ceil(points.length / 4) === 0) && (
                    <text x={p.x} y={h - 8} textAnchor="middle" fontSize="9" fill={labelColor}>
                      {p.label.slice(2)}
                    </text>
                  )}
                </g>
              ))}
            </svg>
          );
        }}
      </ChartCard>

      {/* 3. Calendar Heatmap (GitHub-style) */}
      <ChartCard title="Activity Heatmap" subtitle="Last 16 weeks (112 days)" filename="focus-heatmap.png" isDark={isDark}>
        {(svgRef) => {
          const cells = summary.heatmap;
          const cellSize = 16;
          const gap = 4;
          const cols = 16;
          const w = cols * (cellSize + gap) + 10;
          const h = 7 * (cellSize + gap) + 10;
          const palette = isDark
            ? ['#1e293b', '#4c1d24', '#881337', '#be123c', '#f43f5e']
            : ['#f1f5f9', '#fecdd3', '#fda4af', '#f43f5e', '#be123c'];

          return (
            <svg ref={svgRef} viewBox={`0 0 ${w} ${h}`} className="w-full max-w-md" role="img" aria-label="16 week activity heatmap">
              {cells.map((c, idx) => {
                const col = Math.floor(idx / 7);
                const row = idx % 7;
                return (
                  <rect
                    key={c.date}
                    x={4 + col * (cellSize + gap)}
                    y={4 + row * (cellSize + gap)}
                    width={cellSize}
                    height={cellSize}
                    rx={3}
                    fill={palette[c.level]}
                  >
                    <title>{`${c.date}: ${c.minutes}m`}</title>
                  </rect>
                );
              })}
            </svg>
          );
        }}
      </ChartCard>

      {/* 4. Focus by Hour of Day & Day of Week */}
      <ChartCard
        title="Focus Distribution"
        subtitle={timeDistMode === 'hour' ? 'Minutes by hour of day (0–23)' : 'Minutes by day of week'}
        filename={`focus-by-${timeDistMode}.png`}
        isDark={isDark}
        headerRight={
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTimeDistMode('hour')}
              className={`rounded-md px-2 py-0.5 ${timeDistMode === 'hour' ? 'bg-white text-slate-900 dark:bg-slate-700 dark:text-white' : 'text-slate-500'}`}
            >
              Hour
            </button>
            <button
              type="button"
              onClick={() => setTimeDistMode('weekday')}
              className={`rounded-md px-2 py-0.5 ${timeDistMode === 'weekday' ? 'bg-white text-slate-900 dark:bg-slate-700 dark:text-white' : 'text-slate-500'}`}
            >
              Weekday
            </button>
          </div>
        }
      >
        {(svgRef) => {
          const w = 520;
          const h = 210;
          const pad = { top: 14, right: 12, bottom: 28, left: 36 };
          const maxVal = Math.max(10, ...distData.map((d) => d.minutes));
          const innerW = w - pad.left - pad.right;
          const innerH = h - pad.top - pad.bottom;
          const barW = Math.max(6, innerW / distData.length - 4);

          return (
            <svg ref={svgRef} viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Focus distribution bar chart">
              <line x1={pad.left} y1={pad.top + innerH} x2={w - pad.right} y2={pad.top + innerH} stroke={axisColor} />
              <text x={pad.left - 6} y={pad.top + 8} textAnchor="end" fontSize="10" fill={labelColor}>
                {maxVal}m
              </text>
              {distData.map((d, i) => {
                const bh = (d.minutes / maxVal) * innerH;
                const x = pad.left + i * (innerW / distData.length) + 2;
                const y = pad.top + innerH - bh;
                return (
                  <g key={d.label}>
                    <rect x={x} y={y} width={barW} height={bh} rx={3} fill="#10b981">
                      <title>{`${d.label}: ${d.minutes}m`}</title>
                    </rect>
                    {(timeDistMode === 'weekday' || i % 3 === 0) && (
                      <text x={x + barW / 2} y={h - 8} textAnchor="middle" fontSize="9" fill={labelColor}>
                        {d.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          );
        }}
      </ChartCard>

      {/* 5. Time by Task / Project (Donut) */}
      <ChartCard title="Time by Task / Project" subtitle="Share of focused minutes" filename="time-by-task.png" isDark={isDark}>
        {(svgRef) => {
          const items = summary.byTaskTag;
          if (items.length === 0) return <EmptyChart />;
          const totalMin = items.reduce((acc, it) => acc + it.minutes, 0) || 1;
          const size = 180;
          const cx = size / 2;
          const cy = size / 2;
          const r = 64;
          const circ = 2 * Math.PI * r;
          let offset = 0;

          return (
            <div className="flex flex-wrap items-center gap-6">
              <svg ref={svgRef} width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Time by task donut chart">
                {items.map((item) => {
                  const frac = item.minutes / totalMin;
                  const dash = frac * circ;
                  const seg = (
                    <circle
                      key={item.tag}
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill="none"
                      stroke={item.color}
                      strokeWidth="24"
                      strokeDasharray={`${dash} ${circ - dash}`}
                      strokeDashoffset={-offset}
                      transform={`rotate(-90 ${cx} ${cy})`}
                    >
                      <title>{`${item.tag}: ${item.minutes}m (${item.percentage}%)`}</title>
                    </circle>
                  );
                  offset += dash;
                  return seg;
                })}
                <text x={cx} y={cy + 4} textAnchor="middle" fontSize="14" fontWeight="700" fill={isDark ? '#f8fafc' : '#0f172a'}>
                  {totalMin}m
                </text>
              </svg>
              <ul className="flex-1 space-y-1.5 text-xs">
                {items.slice(0, 6).map((item) => (
                  <li key={item.tag} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.tag}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {item.minutes}m ({item.percentage}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        }}
      </ChartCard>

      {/* 6. Interruption Categories (Bar) */}
      <ChartCard title="Interruption Categories" subtitle="Logged distractions by source" filename="interruption-categories.png" isDark={isDark}>
        {(svgRef) => {
          const cats = summary.interruptionCategories;
          const maxVal = Math.max(1, ...cats.map((c) => c.count));
          const w = 520;
          const h = 210;
          const pad = { top: 14, right: 16, bottom: 28, left: 36 };
          const innerW = w - pad.left - pad.right;
          const innerH = h - pad.top - pad.bottom;
          const barW = Math.min(48, innerW / cats.length - 16);

          return (
            <svg ref={svgRef} viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Interruption categories bar chart">
              <line x1={pad.left} y1={pad.top + innerH} x2={w - pad.right} y2={pad.top + innerH} stroke={axisColor} />
              <text x={pad.left - 6} y={pad.top + 8} textAnchor="end" fontSize="10" fill={labelColor}>
                {maxVal}
              </text>
              {cats.map((c, i) => {
                const bh = (c.count / maxVal) * innerH;
                const x = pad.left + i * (innerW / cats.length) + (innerW / cats.length - barW) / 2;
                const y = pad.top + innerH - bh;
                return (
                  <g key={c.category}>
                    <rect x={x} y={y} width={barW} height={bh} rx={4} fill="#f59e0b">
                      <title>{`${c.label}: ${c.count}`}</title>
                    </rect>
                    <text x={x + barW / 2} y={h - 8} textAnchor="middle" fontSize="10" fill={labelColor}>
                      {c.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          );
        }}
      </ChartCard>

      {/* 7. Energy Before vs After (Paired Line) */}
      <ChartCard
        title="Energy Before vs. After"
        subtitle="Daily average energy (1–5 scale)"
        filename="energy-before-after.png"
        isDark={isDark}
      >
        {(svgRef) => {
          const pts = summary.energySeries;
          if (pts.length === 0) return <EmptyChart message="Log energy levels (1–5) on sessions to see trends." />;
          const w = 520;
          const h = 210;
          const pad = { top: 18, right: 16, bottom: 28, left: 36 };
          const innerW = w - pad.left - pad.right;
          const innerH = h - pad.top - pad.bottom;

          const toXY = (val: number, idx: number) => ({
            x: pad.left + (pts.length === 1 ? innerW / 2 : (idx / (pts.length - 1)) * innerW),
            y: pad.top + innerH - ((val - 1) / 4) * innerH,
          });

          const beforePts = pts
            .map((p, i) => (p.avgBefore !== null ? { ...toXY(p.avgBefore, i), val: p.avgBefore, date: p.date } : null))
            .filter(Boolean) as Array<{ x: number; y: number; val: number; date: string }>;
          const afterPts = pts
            .map((p, i) => (p.avgAfter !== null ? { ...toXY(p.avgAfter, i), val: p.avgAfter, date: p.date } : null))
            .filter(Boolean) as Array<{ x: number; y: number; val: number; date: string }>;

          const beforePath = beforePts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
          const afterPath = afterPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

          return (
            <div>
              <svg ref={svgRef} viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Energy before versus after line chart">
                <line x1={pad.left} y1={pad.top + innerH} x2={w - pad.right} y2={pad.top + innerH} stroke={axisColor} />
                <text x={pad.left - 6} y={pad.top + 8} textAnchor="end" fontSize="10" fill={labelColor}>5</text>
                <text x={pad.left - 6} y={pad.top + innerH} textAnchor="end" fontSize="10" fill={labelColor}>1</text>
                {beforePath && <path d={beforePath} fill="none" stroke="#8b5cf6" strokeWidth="2.5" />}
                {afterPath && <path d={afterPath} fill="none" stroke="#10b981" strokeWidth="2.5" />}
                {beforePts.map((p) => (
                  <circle key={`b-${p.date}`} cx={p.x} cy={p.y} r="3.5" fill="#8b5cf6">
                    <title>{`${p.date} Before: ${p.val}`}</title>
                  </circle>
                ))}
                {afterPts.map((p) => (
                  <circle key={`a-${p.date}`} cx={p.x} cy={p.y} r="3.5" fill="#10b981">
                    <title>{`${p.date} After: ${p.val}`}</title>
                  </circle>
                ))}
              </svg>
              <div className="mt-2 flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-violet-500" /> Energy Before
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Energy After
                </span>
              </div>
            </div>
          );
        }}
      </ChartCard>
    </div>
  );
};

const EmptyChart: React.FC<{ message?: string }> = ({ message = 'No data in current filter range.' }) => (
  <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
    {message}
  </div>
);
