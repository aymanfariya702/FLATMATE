import { BedDouble, Bookmark, Building2, MapPin } from 'lucide-react';
import { FURNISHING_LABELS, PROPERTY_TYPE_LABELS } from '../constants/bengaluru';
import { resolveMediaUrl } from '../utils/media';
import Button from './Button';

const AVAILABILITY_STYLES = {
  available: 'bg-[#3F8178]/12 text-[#3F8178] border-[#3F8178]/25',
  occupied: 'bg-[#172B4D]/10 text-[#172B4D]/75 border-[#172B4D]/20',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200',
};

function PropertyCard({
  property,
  isDemo = false,
  isSaved = false,
  onToggleSave,
  onAction,
}) {
  const {
    title,
    location,
    propertyType = 'flat',
    furnishingStatus,
    monthlyRent,
    bedrooms,
    availabilityStatus = 'available',
    imageUrl,
    images = [],
    amenities = [],
  } = property;

  const primaryImage = resolveMediaUrl(imageUrl || images[0]);
  const formattedRent =
    typeof monthlyRent === 'number'
      ? `₹${monthlyRent.toLocaleString('en-IN')}`
      : monthlyRent;

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-[#172B4D]/12 bg-white transition-colors duration-150 hover:border-[#172B4D]/30">
      <div className="relative aspect-[16/10] w-full bg-[#172B4D]/5">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#172B4D]/40">
            <Building2 className="h-8 w-8" aria-hidden="true" />
            <span className="text-xs font-medium">Bengaluru Listing</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <span className="rounded bg-[#172B4D] px-2.5 py-1 text-xs font-medium text-[#F7F6F2]">
            {PROPERTY_TYPE_LABELS[propertyType] || propertyType}
          </span>
          {isDemo && (
            <span className="rounded border border-[#172B4D]/20 bg-[#F7F6F2]/95 px-2 py-1 text-xs font-medium text-[#172B4D]">
              Demo Data
            </span>
          )}
        </div>

        {!isDemo && onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(property);
            }}
            aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
            aria-pressed={isSaved}
            className={[
              'absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-md border transition-colors cursor-pointer',
              isSaved
                ? 'border-[#3F8178] bg-[#3F8178] text-white'
                : 'border-[#172B4D]/20 bg-white/95 text-[#172B4D] hover:border-[#172B4D]',
            ].join(' ')}
          >
            <Bookmark
              className="h-4 w-4"
              fill={isSaved ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-lg font-bold text-[#172B4D]">
              {formattedRent}
              <span className="text-xs font-normal text-[#172B4D]/60"> / month</span>
            </p>
            <h3 className="mt-1 line-clamp-1 text-base font-semibold text-[#172B4D]">
              {title}
            </h3>
          </div>
          <span
            className={[
              'shrink-0 rounded border px-2 py-0.5 text-xs font-medium capitalize',
              AVAILABILITY_STYLES[availabilityStatus] || AVAILABILITY_STYLES.available,
            ].join(' ')}
          >
            {availabilityStatus}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#172B4D]/75">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[#3F8178]" aria-hidden="true" />
            {location}
          </span>
          {typeof bedrooms === 'number' && (
            <span className="inline-flex items-center gap-1">
              <BedDouble className="h-3.5 w-3.5 text-[#3F8178]" aria-hidden="true" />
              {bedrooms === 0 ? 'Studio / Shared' : `${bedrooms} BHK`}
            </span>
          )}
          {furnishingStatus && (
            <span className="text-[#172B4D]/70">
              {FURNISHING_LABELS[furnishingStatus] || furnishingStatus}
            </span>
          )}
        </div>

        {amenities.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {amenities.slice(0, 3).map((item) => (
              <span
                key={item}
                className="rounded bg-[#F7F6F2] px-2 py-0.5 text-xs text-[#172B4D]/80"
              >
                {item}
              </span>
            ))}
            {amenities.length > 3 && (
              <span className="rounded bg-[#F7F6F2] px-2 py-0.5 text-xs text-[#172B4D]/65">
                +{amenities.length - 3} more
              </span>
            )}
          </div>
        )}

        <div className="mt-5 border-t border-[#172B4D]/10 pt-3">
          <Button
            variant="outline"
            size="sm"
            fullWidth
            onClick={() => onAction?.(property)}
          >
            View Details
          </Button>
        </div>
      </div>
    </article>
  );
}

export default PropertyCard;
