import * as TabsPrimitive from '@radix-ui/react-tabs';
import { BarChart3, Download, Table2 } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { downloadCsv } from '../lib/csv.js';
import { cn } from '../lib/utils.js';
import { pillButton, pillLabel, pillTrack } from './ui/segmented.jsx';

// Every chart ships with the same furniture (NESO/OWID practice): a one-line
// plain-language summary, its data time, a table view of the exact numbers and
// a CSV download. Title and controls live inside one hairline card with 16px
// corners.
export function ChartCard({
  id,
  title,
  summary,
  meta,
  controls,
  table,
  csv,
  className,
  bodyClassName,
  children,
  footnote
}) {
  const [view, setView] = useState('chart');
  const headingId = useId();

  return (
    <section
      id={id}
      className={cn('min-w-0 scroll-mt-20 rounded-panel border border-border bg-card px-4 py-4 sm:px-5', className)}
      aria-labelledby={headingId}
    >
      <TabsPrimitive.Root value={view} onValueChange={setView} className={cn('flex h-full min-w-0 flex-col', bodyClassName)}>
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="max-w-2xl">
            <h2 id={headingId} className="card-title">{title}</h2>
            {summary && <p className="mt-1 text-pretty text-sm text-muted-foreground">{summary}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {controls}
            {table && (
              <TabsPrimitive.List aria-label={`${title}檢視方式`} className={pillTrack}>
                <TabsPrimitive.Trigger value="chart" className={pillButton}>
                  <span className={pillLabel}><BarChart3 className="size-5" aria-hidden="true" />圖表</span>
                </TabsPrimitive.Trigger>
                <TabsPrimitive.Trigger value="table" className={pillButton}>
                  <span className={pillLabel}><Table2 className="size-5" aria-hidden="true" />表格</span>
                </TabsPrimitive.Trigger>
              </TabsPrimitive.List>
            )}
            {csv && (
              <button
                type="button"
                onClick={() => downloadCsv(csv.filename, csv.header, csv.rows)}
                className="group -my-1 inline-flex h-11 items-center"
              >
                <span className="flex h-9 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold transition group-hover:bg-muted">
                  <Download className="size-5" aria-hidden="true" />
                  CSV<span className="sr-only">下載{title}資料</span>
                </span>
              </button>
            )}
          </div>
        </div>

        <TabsPrimitive.Content value="chart" forceMount hidden={view !== 'chart'} className="mt-4 flex min-h-0 min-w-0 flex-1 flex-col outline-none">
          {children}
        </TabsPrimitive.Content>
        {table && (
          <TabsPrimitive.Content value="table" className="mt-4 min-w-0 outline-none">
            <DataTable caption={title} {...table} />
          </TabsPrimitive.Content>
        )}
        {(meta || footnote) && (
          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-3 text-sm text-muted-foreground">
            {footnote && <p className="max-w-3xl">{footnote}</p>}
            {meta && <p className="num">{meta}</p>}
          </div>
        )}
      </TabsPrimitive.Root>
    </section>
  );
}

export function DataTable({ caption, columns, rows, maxHeight = 420 }) {
  const scroller = useRef(null);
  // Which edges still hide columns: drives the fade hint at the right edge and
  // the divider that appears under the frozen first column once it overlaps.
  const [edges, setEdges] = useState({ left: false, right: false });
  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const left = el.scrollLeft > 1;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);
  useEffect(() => {
    measure();
    const el = scroller.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [measure, rows, columns]);

  const frozen = 'sticky left-0 z-[1] bg-card';
  // Borders on sticky cells do not travel with them in a collapsed table, so the
  // divider is a pseudo-element pinned to the cell's right edge; once scrolled it
  // also casts a soft shadow over the columns sliding underneath.
  const edgeLine = cn(
    "after:pointer-events-none after:absolute after:-inset-y-px after:right-0 after:w-px after:bg-[var(--frozen-line)] after:content-['']",
    edges.left && 'after:shadow-[6px_0_6px_-6px_rgb(0_0_0/0.45)]'
  );
  return (
    <div className="relative [--frozen-line:color-mix(in_oklab,var(--foreground)_28%,var(--card))]">
      <div ref={scroller} onScroll={measure} className="max-w-full overflow-auto" style={{ maxHeight }} role="region" aria-label={`${caption}（可捲動表格）`} tabIndex={0}>
        <table className="w-full min-w-[480px] text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 z-[2] bg-card">
            <tr className="border-b border-border text-sm text-muted-foreground">
              {columns.map((column, index) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    'whitespace-nowrap px-3 py-3 font-semibold',
                    column.numeric ? 'text-right' : 'text-left',
                    index === 0 && cn('pl-0 pr-3', frozen, 'z-[3]', edgeLine),
                    index === columns.length - 1 && 'pr-0'
                  )}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b border-border/60 last:border-0">
                {columns.map((column, index) => {
                  const Cell = index === 0 ? 'th' : 'td';
                  return (
                    <Cell
                      key={column.key}
                      scope={index === 0 ? 'row' : undefined}
                      className={cn(
                        'whitespace-nowrap px-3 py-3',
                        column.numeric ? 'num text-right' : 'text-left',
                        index === 0 && cn('pl-0 font-semibold text-left', frozen, edgeLine),
                        index === columns.length - 1 && 'pr-0'
                      )}
                    >
                      {row[column.key]}
                    </Cell>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-card to-transparent transition-opacity',
          edges.right ? 'opacity-100' : 'opacity-0'
        )}
      />
    </div>
  );
}
