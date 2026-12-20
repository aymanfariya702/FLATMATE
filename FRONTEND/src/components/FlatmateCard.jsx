import {
  Bookmark,
  Briefcase,
  Calendar,
  MapPin,
  MessageSquare,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import {
  FOOD_LABELS,
  OCCUPATION_STATUS_LABELS,
  SLEEP_LABELS,
} from '../constants/bengaluru';
import { resolveMediaUrl } from '../utils/media';
import Button from './Button';

function FlatmateCard({
  flatmate,
  isDemo = false,
  isSaved = false,
  connectionStatus = null,
  onToggleSave,
  onConnect,
  onAction,
}) {
  const {
    firstName,
    name,
    profilePhoto,
    workOrStudyStatus,
    occupation,
    preferredLocations = [],
    minBudget,
    maxBudget,
    foodPreference,
    smokingPreference,
    sleepingSchedule,
    preferredMoveInDate,
    moveInLabel,
    aboutMe,
    compatibility,
    compatibilityScore,
  } = flatmate;

  const displayName = firstName || name || 'FlatMate Member';
  const avatarUrl = resolveMediaUrl(profilePhoto);
  const score =
    typeof compatibility?.overallPercentage === 'number'
      ? compatibility.overallPercentage
      : typeof compatibilityScore === 'number'
        ? compatibilityScore
        : null;

  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const formattedMoveIn =
    moveInLabel ||
    (preferredMoveInDate
      ? new Date(preferredMoveInDate).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
        })
      : null);

  const foodText = FOOD_LABELS[foodPreference] || foodPreference;
  const sleepText = SLEEP_LABELS[sleepingSchedule] || sleepingSchedule;
  const occupationLabel = workOrStudyStatus
    ? `${OCCUPATION_STATUS_LABELS[workOrStudyStatus] || workOrStudyStatus} · ${occupation}`
    : occupation;

  return (
    <article className="flex flex-col rounded-lg border border-[#172B4D]/12 bg-white p-5 transition-colors duration-150 hover:border-[#172B4D]/30">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="h-12 w-12 shrink-0 rounded-md border border-[#172B4D]/15 object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-[#172B4D] text-sm font-semibold text-[#F7F6F2]">
              {initials}
            </div>
          )}

          <div>
            <h3 className="text-base font-semibold text-[#172B4D]">
              {displayName}
            </h3>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#172B4D]/70">
              <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#3F8178]" aria-hidden="true" />
              <span className="line-clamp-1">{occupationLabel}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          {score !== null ? (
            <div className="text-right">
              <span className="inline-flex items-center gap-1 rounded border border-[#3F8178]/30 bg-[#3F8178]/10 px-2.5 py-1 text-xs font-semibold text-[#3F8178]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {score}% Match
              </span>
              {isDemo && (
                <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-[#172B4D]/55">
                  Sample Preview
                </p>
              )}
            </div>
          ) : (
            !isDemo && (
              <span className="rounded bg-[#F7F6F2] px-2 py-1 text-[11px] font-medium text-[#172B4D]/65">
                Complete profile for %
              </span>
            )
          )}
        </div>
      </div>

      <div className="mt-4 space-y-2 text-xs text-[#172B4D]/80">
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#3F8178]" aria-hidden="true" />
          <span className="truncate">
            {preferredLocations.join(', ') || 'Bengaluru'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span>
            Budget:{' '}
            <strong className="font-semibold text-[#172B4D]">
              ₹{Number(minBudget).toLocaleString('en-IN')} – ₹
              {Number(maxBudget).toLocaleString('en-IN')}
            </strong>
          </span>
          {formattedMoveIn && (
            <span className="inline-flex items-center gap-1 text-[#172B4D]/70">
              <Calendar className="h-3.5 w-3.5 text-[#3F8178]" aria-hidden="true" />
              {formattedMoveIn}
            </span>
          )}
        </div>
      </div>

      {aboutMe && (
        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#172B4D]/75">
          {aboutMe}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {foodText && (
          <span className="rounded bg-[#F7F6F2] px-2.5 py-1 text-xs font-medium text-[#172B4D]">
            {foodText}
          </span>
        )}
        {sleepText && (
          <span className="rounded bg-[#F7F6F2] px-2.5 py-1 text-xs font-medium text-[#172B4D]">
            {sleepText}
          </span>
        )}
        {smokingPreference && isDemo && (
          <span className="rounded bg-[#F7F6F2] px-2.5 py-1 text-xs font-medium text-[#172B4D]">
            {smokingPreference}
          </span>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#172B4D]/10 pt-3">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => onAction?.(flatmate)}
        >
          View Profile
        </Button>

        {!isDemo && onConnect && (
          <Button
            variant={connectionStatus === 'accepted' ? 'primary' : 'teal'}
            size="sm"
            disabled={connectionStatus === 'pending'}
            onClick={() => onConnect(flatmate)}
          >
            {connectionStatus === 'accepted' ? (
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Chat</span>
              </span>
            ) : connectionStatus === 'pending' ? (
              <span>Requested</span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Connect</span>
              </span>
            )}
          </Button>
        )}

        {!isDemo && onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(flatmate)}
            aria-label={isSaved ? 'Remove saved profile' : 'Save profile'}
            aria-pressed={isSaved}
            className={[
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
              isSaved
                ? 'border-[#3F8178] bg-[#3F8178] text-white'
                : 'border-[#172B4D]/20 bg-white text-[#172B4D] hover:border-[#172B4D]',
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
    </article>
  );
}

export default FlatmateCard;
