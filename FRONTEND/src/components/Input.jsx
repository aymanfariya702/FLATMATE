import { useId } from 'react';

function Input({
  label,
  id,
  error,
  helperText,
  icon: Icon,
  required = false,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-[#172B4D]"
        >
          {label}
          {required && <span className="ml-1 text-[#3F8178]">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#172B4D]/50"
            aria-hidden="true"
          />
        )}
        <input
          id={inputId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? errorId : helperText ? helperId : undefined
          }
          className={[
            'w-full rounded-md border bg-white py-2.5 text-sm text-[#172B4D] placeholder:text-[#172B4D]/45',
            'transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1',
            Icon ? 'pl-9 pr-3.5' : 'px-3.5',
            error
              ? 'border-red-600 focus:border-red-600 focus:ring-red-600/25'
              : 'border-[#172B4D]/20 hover:border-[#172B4D]/40 focus:border-[#3F8178] focus:ring-[#3F8178]/25',
            className,
          ].join(' ')}
          {...props}
        />
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-red-700">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={helperId} className="mt-1.5 text-xs text-[#172B4D]/65">
          {helperText}
        </p>
      )}
    </div>
  );
}

export default Input;
