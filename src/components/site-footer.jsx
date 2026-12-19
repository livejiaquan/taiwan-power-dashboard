// Kept to a few lines: the source links already live in 資料來源與下載, so they
// are not repeated here. The credit and the "not affiliated" notice stay visible.
export function SiteFooter() {
  return (
    <footer className="mt-8 border-t border-border px-3 pb-24 pt-6 text-sm text-muted-foreground lg:pb-8">
      <div className="mx-auto max-w-[1280px] space-y-2">
        <p>
          資料提供：台灣電力股份有限公司，依政府資料開放授權條款第 1 版使用。本站與台電無隸屬關係，亦不代表台電背書；約每 10 分鐘嘗試更新快照，請以來源時間與台電公告為準。
        </p>
        <p>© 2026 Lim Jia Quan</p>
      </div>
    </footer>
  );
}
