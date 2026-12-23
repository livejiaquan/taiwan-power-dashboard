import { describeReserveStatus, formatNumber, formatPercent, getPositiveCategories } from '../../js/dashboard-presenter.js';
import { fuelColor } from '../lib/fuel.js';
import { levelFor } from '../lib/status.js';
import { useUnit } from '../lib/units.jsx';
import { cn } from '../lib/utils.js';
import { DataTime } from './data-time.jsx';
import { LampLegend } from './lamp-legend.jsx';
import { Stat } from './stat.jsx';

const SHORT_LABEL = { 'other-renewable': '其他再生', cogeneration: '汽電共生' };

function Card({ className, children, ...props }) {
  return (
    <div className={cn('rounded-panel border border-border bg-card p-4', className)} {...props}>
      {children}
    </div>
  );
}

// Three tiles in a row, all 76px wide with the label underneath: reserve
// capacity as a figure, then utilisation and renewable share as ring gauges.
// The light itself is already stated above the big number and in the lamp card.
function ReserveTile({ level, snapshot, valueText, unit }) {
  const key = snapshot || !level ? null : level.token;
  const missing = valueText === '--';
  return (
    <div className="flex flex-col items-center gap-2">
      <span
        className="grid size-[76px] place-content-center rounded-panel border-2 text-center leading-tight"
        style={{ borderColor: key ? `var(--status-${key}-bg)` : 'var(--track)' }}
      >
        <span className="num text-base font-semibold">{valueText}</span>
        {!missing && <span className="text-xs font-semibold text-muted-foreground">{unit}</span>}
      </span>
      <span className="text-sm font-semibold text-muted-foreground">備轉容量</span>
    </div>
  );
}

function RingTile({ value, label, color }) {
  const size = 76;
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const sweep = 0.75; // open at the bottom
  const fraction = Math.max(0, Math.min(1, value / 100));
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="relative grid size-[76px] place-items-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 rotate-[135deg]" aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--track)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${circumference * sweep} ${circumference}`} />
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${circumference * sweep * fraction} ${circumference}`} />
        </svg>
        <span className="num text-base font-semibold">{formatPercent(value, 0)}</span>
      </span>
      <span className="text-sm font-semibold text-muted-foreground">{label}</span>
    </div>
  );
}

// Fuel list: colour square, label, then a bar on a shared scale with its value.
function MixList({ model }) {
  const { power, powerValue, unitLabel } = useUnit();
  const categories = getPositiveCategories(model)
    .sort((a, b) => b.netGenerationMw - a.netGenerationMw);
  const max = Math.max(...categories.map((category) => category.netGenerationMw), 1);
  const total = categories.reduce((sum, category) => sum + category.netGenerationMw, 0);

  return (
    <Card>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="card-title">電從哪裡來</h2>
        <p className="num text-sm text-muted-foreground">合計 {power(total)}</p>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">目前淨發電（{unitLabel}）與占比；條長相對於最大的一項</p>
      <ul className="mt-3 space-y-2">
        {categories.map((category) => {
          const share = total > 0 ? (category.netGenerationMw / total) * 100 : 0;
          return (
            <li key={category.key} className="grid grid-cols-[88px_minmax(0,1fr)_7.5rem] items-center gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span className="size-3 shrink-0 rounded-full" style={{ background: fuelColor(category) }} aria-hidden="true" />
                <span className="truncate">{SHORT_LABEL[category.key] || category.labelZh}</span>
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-track" aria-hidden="true">
                <span className="block h-full min-w-px rounded-full" style={{ width: `${(category.netGenerationMw / max) * 100}%`, background: fuelColor(category) }} />
              </span>
              <span className="num whitespace-nowrap text-right text-muted-foreground">{powerValue(category.netGenerationMw)} · {formatPercent(share, 1)}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

// The status panel: stacked cards with hairline borders and 16px corners. The
// reserve rate is the focal point; the official light and two gauges sit in a
// tile row, and the lamp scale is the panel's legend card.
export function StatusHero({ model, freshness, trust, timeLabel }) {
  const { powerValue, unitLabel } = useUnit();
  const status = describeReserveStatus(model, freshness);
  const level = levelFor(status.indicator);
  const Icon = level?.icon;
  const snapshot = status.muted;
  const { metrics, supply } = model;
  const capacityMw = supply.realHourMaxSupplyCapacityMw ?? metrics.forecastMaxSupplyCapacityMw;

  return (
    <section id="status" aria-labelledby="hero-title" className="scroll-mt-20 space-y-3">
      <Card className="pb-4">
        <DataTime
          freshness={freshness}
          trust={trust}
          title={<h1 id="hero-title" className="card-title">台灣現在的電夠不夠？</h1>}
        />

        <p className="mt-4 text-sm text-muted-foreground">{status.contextLabel}</p>
        <p className="mt-1 flex items-center gap-2 text-base font-semibold">
          {Icon && <Icon className="size-4" aria-hidden="true" />}
          <span>{level ? `${level.name} · ${model.health.labelZh}` : model.health.labelZh}</span>
        </p>
        <div
          role="meter"
          aria-label="今日尖峰預估備轉容量率"
          aria-valuemin={0}
          aria-valuemax={Math.max(30, Math.ceil(metrics.forecastReserveRatePercent))}
          aria-valuenow={Math.max(0, metrics.forecastReserveRatePercent)}
          aria-valuetext={status.ariaValueText}
          className="num mt-2 text-6xl font-semibold tracking-[-0.03em] max-[359px]:text-[80px]"
          style={{ color: snapshot || !level ? undefined : `var(--status-${level.token}-text)` }}
        >
          {status.rateText}
        </div>
        <p className="mt-2 text-pretty text-sm text-muted-foreground">今日尖峰預估備轉容量率，{status.summary}。</p>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <ReserveTile level={level} snapshot={snapshot} valueText={powerValue(metrics.forecastReserveCapacityMw)} unit={unitLabel} />
          <RingTile value={metrics.currentUtilizationPercent} label="使用率" color="var(--accent)" />
          <RingTile value={metrics.renewableSharePercent} label="再生能源" color="var(--renew)" />
        </div>
      </Card>

      <LampLegend level={level} snapshot={snapshot} rate={metrics.forecastReserveRatePercent} reserveMw={metrics.forecastReserveCapacityMw} />

      <Card>
        <h2 className="card-title">{timeLabel === '目前' ? '此刻的電網' : '最後更新時的電網'}</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4">
          <Stat label={`${timeLabel}用電`} value={powerValue(metrics.currentLoadMw)} unit={unitLabel} />
          <Stat label="最大供電能力" value={powerValue(capacityMw)} unit={unitLabel} />
          <Stat label="備轉容量" value={powerValue(metrics.forecastReserveCapacityMw)} unit={unitLabel} />
          <Stat label="預估尖峰負載" value={powerValue(metrics.forecastPeakDemandMw)} unit={unitLabel} />
          <Stat label="尖峰時段" value={supply.forecastPeakHourRange || '--'} />
          <Stat label="昨日尖峰備轉" value={`${formatNumber(supply.yesterdayReserveRatePercent, 2)}%`} />
        </dl>
      </Card>

      <MixList model={model} />
    </section>
  );
}
