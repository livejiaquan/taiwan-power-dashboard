import { CloudOff, ExternalLink, RefreshCw } from 'lucide-react';

import { Card } from './ui/card.jsx';

// Mirrors the first screen (panel of cards beside the chart canvas) so
// nothing jumps when the validated data arrives. index.html paints the same
// blocks before the app bundle runs.
export function LoadingState() {
  return (
    <div className="grid gap-3 lg:grid-cols-[458px_minmax(0,1fr)]" aria-busy="true" aria-label="正在驗證台電資料">
      <div className="h-[1100px] rounded-panel bg-panel px-5 pt-8">
        <p className="text-base font-medium">台灣現在的電夠不夠？</p>
        <p className="mt-3 flex items-center gap-2 text-base text-muted-foreground">
          <RefreshCw className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          正在確認台電資料…
        </p>
        <div className="mt-6 h-40 animate-pulse rounded-panel bg-card" />
        <div className="mt-3 h-28 animate-pulse rounded-panel bg-card" />
      </div>
      <div className="hidden h-[calc(100vh-24px)] animate-pulse rounded-panel bg-card lg:block" />
      <p className="sr-only">正在驗證台電資料時間與來源…</p>
    </div>
  );
}

export function UnavailableState({ onRetry, loading }) {
  return (
    <Card className="px-4 py-12 text-center sm:px-5">
      <CloudOff className="mx-auto size-6 text-status-r" aria-hidden="true" />
      <h2 className="mt-4 text-lg font-bold">目前無法確認供電狀態</h2>
      <p className="mx-auto mt-2 max-w-md text-base text-muted-foreground">
        未取得兩份可驗證的台電官方資料。為避免誤導，這裡不顯示舊數字或示範資料。
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={onRetry}
          disabled={loading}
          aria-busy={loading}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-60"
        >
          <RefreshCw className={loading ? 'size-5 animate-spin' : 'size-5'} aria-hidden="true" />
          重新檢查
        </button>
        <a
          href="https://www.taipower.com.tw/d006/loadGraph/loadGraph/genshx_.html"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold hover:bg-muted"
        >
          台電今日電力資訊
          <ExternalLink className="size-5" aria-hidden="true" />
        </a>
      </div>
    </Card>
  );
}
