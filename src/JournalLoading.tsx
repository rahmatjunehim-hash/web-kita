export function JournalLoading() {
  return (
    <div className="journalLoading" role="status" aria-live="polite">
      <span>Journal<span className="loadingDots">...</span></span>
    </div>
  )
}
