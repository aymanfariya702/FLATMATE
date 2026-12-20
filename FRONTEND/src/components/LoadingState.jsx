import { Loader2 } from 'lucide-react';

function LoadingState({ message = 'Loading...', fullPage = false }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'flex flex-col items-center justify-center gap-3 text-center',
        fullPage ? 'min-h-[55vh] py-16' : 'py-10',
      ].join(' ')}
    >
      <Loader2 className="h-7 w-7 animate-spin text-[#3F8178]" aria-hidden="true" />
      <p className="text-sm font-medium text-[#172B4D]/75">{message}</p>
    </div>
  );
}

export default LoadingState;
