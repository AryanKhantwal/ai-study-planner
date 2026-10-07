import { forwardRef } from "react";

const FormField = forwardRef(function FormField(
  { label, error, icon: Icon, rightSlot, id, ...inputProps },
  ref
) {
  return (
    <div>
      <label htmlFor={id} className="label-field">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-700 pointer-events-none"
          />
        )}
        <input
          id={id}
          ref={ref}
          className={`input-field ${Icon ? "pl-10" : ""} ${rightSlot ? "pr-10" : ""} ${
            error ? "border-bad-500/60 focus:border-bad-500" : ""
          }`}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          {...inputProps}
        />
        {rightSlot && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2">{rightSlot}</div>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-xs text-bad-400 mt-1.5">
          {error}
        </p>
      )}
    </div>
  );
});

export default FormField;
