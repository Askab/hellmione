// Input with a leading icon, label below and an optional error message.
// `trailing` renders inside the control after the input (e.g. a show/hide button).
export default function TextField({
  id,
  label,
  hideLabel = false,
  icon: Icon,
  error,
  trailing,
  ...inputProps
}) {
  const errorId = `${id}-error`;

  return (
    <div className="field">
      <div className={`field__control${error ? ' field__control--error' : ''}`}>
        {Icon && <Icon className="field__icon" />}
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          {...inputProps}
        />
        {trailing}
      </div>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'field__label'}>
        {label}
      </label>
      {error && (
        <p id={errorId} className="field__error">{error}</p>
      )}
    </div>
  );
}
