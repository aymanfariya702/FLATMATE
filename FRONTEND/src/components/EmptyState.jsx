import { Inbox } from 'lucide-react';
import Button from './Button';

function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing found',
  description = 'Try adjusting your search or filters to see more results.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#172B4D]/20 bg-white px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-md bg-[#F7F6F2] text-[#3F8178]">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-[#172B4D]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#172B4D]/70">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button variant="outline" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

export default EmptyState;
