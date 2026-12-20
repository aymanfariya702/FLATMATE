import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-[#172B4D] text-[#F7F6F2] hover:bg-[#172B4D]/90 focus-visible:ring-[#172B4D]',
  teal:
    'bg-[#3F8178] text-white hover:bg-[#3F8178]/90 focus-visible:ring-[#3F8178]',
  outline:
    'border border-[#172B4D]/25 bg-white text-[#172B4D] hover:border-[#172B4D] hover:bg-[#F7F6F2] focus-visible:ring-[#172B4D]',
  ghost:
    'bg-transparent text-[#172B4D] hover:bg-[#172B4D]/5 focus-visible:ring-[#172B4D]',
  danger:
    'bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-700',
};

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
};

function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  fullWidth = false,
  className = '',
  ...props
}) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F6F2]',
        'disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...props}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      <span>{children}</span>
    </button>
  );
}

export default Button;
