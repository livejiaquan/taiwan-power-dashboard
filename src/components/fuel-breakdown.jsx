import { useMemo, useState } from 'react';

import { formatPercent } from '../../js/dashboard-presenter.js';
import { fuelColor, sortByFuelOrder } from '../lib/fuel.js';
import { cn } from '../lib/utils.js';
import { readToken } from '../lib/tokens.js';
import { useUnit } from '../lib/units.jsx';
import { ChartCard } from './chart-card.jsx';
import { DeferredChart } from './deferred-chart.jsx';
import { Segmented } from './ui/segmented.jsx';

// ECharts is the heaviest dependency; load it after the status cards render.

function capacityFactor(category) {
  if (!Number.isFinite(category.capacityMw) || category.capacityMw <= 0) return null;
  if (!Number.isFinite(category.netGenerationMw)) return null;
  return Math.max(0, (category.netGenerationMw / category.capacityMw) * 100);
}

function tooltipBase() {
  return {
    backgroundColor: readToken('--popover'),
    borderColor: readToken('--border'),
    textStyle: { color: readToken('--popover-foreground'), fontFamily: 'Barlow, "PingFang TC", "Noto Sans TC", sans-serif', fontSize: 12 },
    extraCssText: 'border-radius:10px;box-shadow:0 8px 24px rgb(0 0 0 / .12);'
  };
}

function donutOption(categories, total, power) {
  return {
    animationDuration: 500,
    tooltip: {
      ...tooltipBase(),
      trigger: 'item',
      formatter: (item) => `<b>${item.name}</b><br/>${power(item.value)} · ${formatPercent(item.percent)}`
    },
    series: [{
      type: 'pie',
      radius: ['62%', '88%'],
      padAngle: 1.2,
      itemStyle: { borderRadius: 4, borderColor: readToken('--card'), borderWidth: 1 },
      label: { show: false },
      emphasis: { scale: true, scaleSize: 4 },
      data: categories.map((category) => ({
        name: category.labelZh,
        value: category.netGenerationMw,
        itemStyle: { color: fuelColor(category) }
      }))
    }],
    graphic: [],
    title: { show: false },
    _total: total
  };
}

function factorOption(categories, power) {
  const rows = categories.filter((category) => capacityFactor(category) !== null).reverse();
  const muted = readToken('--muted-foreground');
  return {
    animationDuration: 500,
    grid: { left: 8, right: 48, top: 4, bottom: 4, containLabel: true },
    tooltip: {
      ...tooltipBase(),
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: ([item]) => {
        const category = rows[item.dataIndex];
        return `<b>${category.labelZh}</b><br/>輸出 ${power(category.netGenerationMw)} / 裝置 ${power(category.capacityMw)}<br/>容量使用率 ${formatPercent(item.value)}`;
      }
    },
    xAxis: { type: 'value', max: 100, show: false },
    yAxis: {
      type: 'category',
      data: rows.map((category) => category.labelZh),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: muted, fontSize: 12 }
    },
    series: [{
      type: 'bar',
      barWidth: 12,
      showBackground: true,
      backgroundStyle: { color: readToken('--track'), borderRadius: 6 },
      itemStyle: { borderRadius: 6 },
      label: {
        show: true,
        position: 'right',
        color: readToken('--foreground'),
        fontSize: 12,
        formatter: (item) => formatPercent(item.value, 0)
      },
      data: rows.map((category) => ({
        value: Number(capacityFactor(category).toFixed(1)),
        itemStyle: { color: fuelColor(category) }
      }))
    }]
  };
}

export function FuelBreakdown({ model, theme }) {
  const { power, powerValue, unitLabel } = useUnit();
  const [view, setView] = useState('share');
  const ordered = useMemo(() => sortByFuelOrder(model.categories), [model.categories]);
  const positive = ordered.filter((category) => category.netGenerationMw > 0);
  const total = positive.reduce((sum, category) => sum + category.netGenerationMw, 0);

  const option = useMemo(
    () => (view === 'share' ? donutOption(positive, total, power) : factorOption(positive, power)),
    // theme is a dependency so colours are re-read from CSS tokens on switch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view, model, theme, power]
  );

  return (
    <ChartCard
      id="mix"
      title="發電結構"
      summary="依燃料別彙整台電各機組的即時淨發電量。切換「容量使用率」可看各燃料別目前發出的電佔其裝置容量的比例。"
      controls={(
        <Segmented
          label="圖表內容"
          value={view}
          onChange={setView}
          options={[{ value: 'share', label: '輸出占比' }, { value: 'factor', label: '容量使用率' }]}
        />
      )}
      csv={{
        filename: 'taipower-fuel-mix.csv',
        header: ['燃料別', '淨發電(MW)', '占比(%)', '裝置容量(MW)', '運轉機組', '機組數'],
        rows: ordered.map((category) => [
          category.labelZh,
          category.netGenerationMw,
          category.sharePercent,
          category.capacityMw ?? '',
          category.activeUnitCount,
          category.unitCount
        ])
      }}
      meta={`機組資料時間 ${model.generation?.updatedAt?.replace('T', ' ').slice(0, 16) || '--'}`}
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
        <div className="relative h-[260px] self-center sm:h-[300px]">
          <DeferredChart
            placeholderClassName="mx-auto aspect-square rounded-full"
            option={option}
            className="h-full w-full"
            ariaLabel={view === 'share' ? '燃料別輸出占比圓環圖' : '燃料別容量使用率長條圖'}
          />
          {view === 'share' && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
              <div>
                <div className="text-sm text-muted-foreground">正輸出合計</div>
                <div className="num text-2xl font-bold tracking-tight">{powerValue(total)}</div>
                <div className="text-sm text-muted-foreground">{unitLabel}</div>
              </div>
            </div>
          )}
        </div>

        <div className="min-w-0">
          {/* Phones get stacked rows (nothing scrolls sideways); the table starts at sm. */}
          <p className="mb-2 text-sm text-muted-foreground sm:hidden">
            {view === 'share' ? '條長為占正輸出合計的比例' : '條長為輸出占裝置容量的比例（使用率）'}
          </p>
          <ul className="divide-y divide-border sm:hidden" aria-label="燃料別發電明細">
            {ordered.map((category) => {
              const negative = category.netGenerationMw < 0;
              const factor = capacityFactor(category);
              const showFactor = view === 'factor';
              const bar = showFactor ? Math.min(100, factor ?? 0) : negative ? 0 : Math.min(100, Math.max(0, category.sharePercent));
              const right = showFactor
                ? (factor === null ? '' : `使用率 ${formatPercent(factor, 0)}`)
                : negative ? '—' : formatPercent(category.sharePercent);
              const hasCapacity = Number.isFinite(category.capacityMw);
              return (
                <li key={category.key} className="py-3 first:pt-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2 font-semibold">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ background: fuelColor(category) }} aria-hidden="true" />
                      {category.labelZh}
                    </span>
                    <span className={cn('num shrink-0 font-bold', negative && 'text-muted-foreground')}>{power(category.netGenerationMw)}</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
                    <span className="num min-w-0">{hasCapacity ? `裝置 ${power(category.capacityMw)} · ` : ''}運轉 {category.activeUnitCount}/{category.unitCount}</span>
                    <span className="num shrink-0">{right}</span>
                  </div>
                  <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-track" aria-hidden="true">
                    <span className="block h-full rounded-full" style={{ width: `${bar}%`, background: fuelColor(category) }} />
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="hidden overflow-x-auto sm:block" role="region" aria-label="燃料別發電明細（可捲動表格）" tabIndex={0}>
          <table className="w-full min-w-[520px] text-sm">
            <caption className="sr-only">燃料別發電明細</caption>
            <thead>
              <tr className="border-b border-border text-left text-sm text-muted-foreground">
                <th scope="col" className="py-2 pr-3 font-semibold">燃料別</th>
                <th scope="col" className="px-2 py-2 text-right font-semibold">淨發電</th>
                <th scope="col" className="px-2 py-2 text-right font-semibold">占比</th>
                <th scope="col" className="px-2 py-2 text-right font-semibold">裝置容量</th>
                <th scope="col" className="py-2 pl-3 text-right font-semibold">運轉機組</th>
              </tr>
            </thead>
            <tbody>
              {ordered.map((category) => {
                const negative = category.netGenerationMw < 0;
                return (
                  <tr key={category.key} className="border-b border-border/60 last:border-0">
                    <th scope="row" className="py-4 pr-3 text-left font-semibold">
                      <span className="flex items-center gap-2">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: fuelColor(category) }} aria-hidden="true" />
                        {category.labelZh}
                      </span>
                    </th>
                    <td className={cn('num px-2 py-4 text-right font-bold', negative && 'text-muted-foreground')}>
                      {power(category.netGenerationMw)}
                    </td>
                    <td className="num px-2 py-4 text-right">
                      {negative ? '—' : formatPercent(category.sharePercent)}
                    </td>
                    <td className="num px-2 py-4 text-right text-muted-foreground">{Number.isFinite(category.capacityMw) ? power(category.capacityMw) : '—'}</td>
                    <td className="num py-4 pl-3 text-right text-muted-foreground">
                      {category.activeUnitCount}/{category.unitCount}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            儲能充電負載為負值，表示電池正在充電吸收電力，不計入占比。部分機組未公布裝置容量，容量合計僅含已知值。
          </p>
        </div>
      </div>
    </ChartCard>
  );
}
