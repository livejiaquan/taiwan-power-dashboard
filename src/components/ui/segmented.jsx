import { cn } from '../../lib/utils.js';

// The one switch style on the page: a 36px pill track with the selected option
// raised in --muted-strong. Each button is 44px tall so it is easy to tap, but
// only its 36px label draws, so the track stays slim beside other controls.
export const pillTrack = 'inline-flex h-9 items-center rounded-full bg-muted';
export const pillButton = 'group -my-1 inline-flex h-11 items-center disabled:cursor-not-allowed disabled:opacity-50';
export const pillLabel = cn(
  'flex h-9 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold text-muted-foreground transition',
  'group-hover:text-foreground',
  'group-aria-pressed:bg-muted-strong group-aria-pressed:text-foreground',
  'group-data-[state=active]:bg-muted-strong group-data-[state=active]:text-foreground'
);

// A pressed-button group for switching what a chart shows. Unlike tabs it does
// not imply separate panels, so it carries no aria-controls.
export function Segmented({ label, value, onChange, options, className }) {
  return (
    <div className={cn(pillTrack, className)} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          disabled={option.disabled}
          onClick={() => onChange(option.value)}
          className={cn(pillButton, className && 'flex-1')}
        >
          <span className={cn(pillLabel, className && 'w-full')}>{option.label}</span>
        </button>
      ))}
    </div>
  );
}
