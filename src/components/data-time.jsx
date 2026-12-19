import { ExternalLink, Info } from 'lucide-react';
import { useId, useState } from 'react';

import { describeDataTime, formatClockTime, formatDataAge } from '../../js/dashboard-presenter.js';
import { cn } from '../lib/utils.js';

const TAIPOWER_LIVE = 'https://www.taipower.com.tw/d006/loadGraph/loadGraph/genshx_.html';
const OFFICIAL = '台電官網';

function SourceTime({ label, source }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="num font-semibold">
        {source.observedAt ? `${formatClockTime(source.observedAt)}（${formatDataAge(source.ageMinutes)}）` : '--'}
      </dd>
    </div>
  );
}

// The note ends by pointing at 台電官網; those words become the link so the
// sentence is not followed by a second, redundant link.
function Note({ text }) {
  const at = text.lastIndexOf(OFFICIAL);
  return (
    <p className="mt-2 max-w-xl text-pretty text-sm text-muted-foreground">
      {at < 0 ? text : text.slice(0, at)}
      {at >= 0 && (
        <a
          href={TAIPOWER_LIVE}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-foreground underline underline-offset-4 hover:text-accent"
        >
          {OFFICIAL}
          <ExternalLink className="size-4" aria-hidden="true" />
          <span className="sr-only">（另開新視窗）</span>
        </a>
      )}
      {at >= 0 && text.slice(at + OFFICIAL.length)}
    </p>
  );
}

// The data time sits beside the answer, not in a banner above it: neutral
// when fresh, amber when old, and only past six hours does it add a sentence
// and the official link. Both feeds collapse into one label keyed to the
// older one; the per-feed times live behind 資料說明. It is a live region so the
// label re-ages audibly.
export function DataTime({ freshness, trust, title }) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const time = describeDataTime(freshness);
  if (!time) return title;
  const amber = time.tone === 'amber';

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        {title}
        {/* Icon button on the title row: 44px to tap, 24px to look at. */}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={detailsId}
          aria-label="資料時間說明"
          title="資料時間說明"
          onClick={() => setOpen((value) => !value)}
          className="-my-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground"
        >
          <Info className={cn('size-5', open && 'text-foreground')} aria-hidden="true" />
        </button>
      </div>

      {/* Plain text, not a pill: only things you can tap get a fill. The dot is
          neutral so it is never mistaken for the green supply light. */}
      <p
        aria-live="polite"
        className={cn('num flex items-center gap-2 text-sm font-medium', amber ? 'text-status-y-text' : 'text-muted-foreground')}
      >
        <span className={cn('size-2 shrink-0 rounded-full', amber ? 'bg-status-y' : 'bg-muted-foreground')} aria-hidden="true" />
        <span className="sr-only">{time.tierLabel}，</span>
        {time.label}
      </p>

      {time.note && <Note text={time.note} />}

      <div id={detailsId} hidden={!open} className="mt-3 max-w-xl rounded-control bg-muted px-4 py-3 text-sm">
        <dl className="flex flex-wrap gap-x-6 gap-y-1">
          <SourceTime label="供需資料" source={trust.sources.supply} />
          <SourceTime label="機組資料" source={trust.sources.generation} />
        </dl>
        <p className="mt-2 text-pretty text-muted-foreground">
          {trust.message} 來源：{trust.sourceText.replace('台電官方資料 · ', '')}。
        </p>
      </div>
    </div>
  );
}
