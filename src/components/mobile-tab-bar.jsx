import { useEffect, useState } from 'react';
import { BarChart3, BookOpen, Cpu, Gauge } from 'lucide-react';

import { cn } from '../lib/utils.js';

const TABS = [
  ['status', '狀態', Gauge],
  ['trend', '趨勢', BarChart3],
  ['units', '機組', Cpu],
  ['about', '說明', BookOpen]
];

// Sections below the first screen mount a moment after the page does, so a tap
// can arrive before its target exists. Wait for it instead of letting the
// browser's hash jump land somewhere else.
function scrollToSection(id) {
  const go = () => {
    const el = document.getElementById(id);
    if (!el) return false;
    el.scrollIntoView({ block: 'start' });
    history.replaceState(null, '', `#${id}`);
    return true;
  };
  if (go()) return;
  const observer = new MutationObserver(() => {
    if (go()) observer.disconnect();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => observer.disconnect(), 8000);
}

// The current section is the last one whose top has passed the sticky header.
function useActiveSection() {
  const [active, setActive] = useState('status');
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current = TABS[0][0];
      for (const [id] of TABS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.35) current = id;
      }
      setActive(atEnd && document.getElementById('about') ? 'about' : current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return active;
}

// Flat bottom bar for phones: thumb-reachable section jumps.
// Desktop keeps the inline navigation in the header instead.
export function MobileTabBar() {
  const active = useActiveSection();
  return (
    <nav
      aria-label="快速前往"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border bg-sidebar lg:hidden"
    >
      <ul className="mx-auto flex max-w-md items-center justify-around px-2">
        {TABS.map(([id, label, Icon]) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? 'location' : undefined}
              onClick={(event) => {
                event.preventDefault();
                scrollToSection(id);
              }}
              className={cn(
                'flex min-w-14 flex-col items-center gap-1 px-3 py-2 text-sm font-medium transition hover:text-foreground',
                active === id ? 'text-accent' : 'text-muted-foreground'
              )}
            >
              <Icon className="size-6" aria-hidden="true" />
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
