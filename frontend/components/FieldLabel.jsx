export default function FieldLabel({ children, title, helpLabel, ...props }) {
  function explain(event) {
    event.preventDefault();
    event.stopPropagation();
    document.querySelector("#field-help-content").textContent = title;
    document.querySelector("#field-help-dialog").showModal();
  }
  return (
    <label {...props} title={title} data-field-title={helpLabel}>
      {children}
      <button type="button" className="field-help" aria-label={`说明：${helpLabel}`} onClick={explain}>
        ?
      </button>
    </label>
  );
}
