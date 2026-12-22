export function JournalLoading() {
  return (
    <div className="journalLoading" role="status" aria-live="polite">
      <div className="journalLoadingContent">
        <div className="journalBook" aria-hidden="true">
          <i className="bookLeft" /><i className="bookRight" /><i className="bookTurn" />
        </div>
        <span>Journal<span className="loadingDots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></span>
      </div>
    </div>
  )
}
