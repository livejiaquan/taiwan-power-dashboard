// One figure with its label: the same look in the status panel and under the
// load curve. The label sits on top and the number on the bottom edge, so
// figures in one row line up even when a label wraps.
export function Stat({ label, value, unit }) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="num text-xl font-semibold leading-snug">
        {value}
        {unit && value !== '--' && <span className="whitespace-nowrap text-sm font-semibold text-muted-foreground">{`\u00a0${unit}`}</span>}
      </dd>
    </div>
  );
}
