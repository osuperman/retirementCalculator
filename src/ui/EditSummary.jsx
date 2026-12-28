import './EditSummary.css';

// Keep one native disclosure target for touch, keyboard and screen readers.
// The visible action follows the details element, including jumps from Search.
export function EditSummary({children}) {
  return <summary className="edit-summary">
    {children}
    <span className="edit-action">
      <span>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M3 13.5 13.7 2.8a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L6.5 17 2 18zM12 4.5 15.5 8"/>
        </svg>
        Edit
      </span>
      <span>Close</span>
    </span>
  </summary>;
}
