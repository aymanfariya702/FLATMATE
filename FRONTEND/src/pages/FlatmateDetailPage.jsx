import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  Flag,
  Lock,
  MapPin,
  MessageSquare,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import Button from '../components/Button';
import ErrorMessage from '../components/ErrorMessage';
import LoadingState from '../components/LoadingState';
import ReportModal from '../components/ReportModal';
import {
  CLEANLINESS_LABELS,
  FOOD_LABELS,
  OCCUPATION_STATUS_LABELS,
  SLEEP_LABELS,
  SMOKING_LABELS,
} from '../constants/bengaluru';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { resolveMediaUrl } from '../utils/media';

function FlatmateDetailPage() {
  const { profileId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [flatmate, setFlatmate] = useState(null);
  const [viewerHasProfile, setViewerHasProfile] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(null);

  const [introMessage, setIntroMessage] = useState('');
  const [isSendingConnect, setIsSendingConnect] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;

    const loadFlatmate = async () => {
      setIsLoading(true);
      setError('');
      try {
        const res = await api.get(`/flatmates/${profileId}`);
        if (!active) return;
        setFlatmate(res.data.flatmate);
        setViewerHasProfile(Boolean(res.data.viewerHasProfile));
        setIsOwnProfile(Boolean(res.data.isOwnProfile));
        setIsSaved(Boolean(res.data.isSaved));
        setConnectionStatus(res.data.connectionStatus || null);
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              'Flatmate profile not found or unavailable.'
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadFlatmate();
    return () => {
      active = false;
    };
  }, [profileId, isAuthenticated]);

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/flatmates/${profileId}` } } });
      return;
    }

    setActionError('');
    try {
      if (isSaved) {
        await api.delete(`/flatmates/${profileId}/save`);
        setIsSaved(false);
      } else {
        await api.post(`/flatmates/${profileId}/save`);
        setIsSaved(true);
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Unable to update saved state.');
    }
  };

  const handleConnect = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/flatmates/${profileId}` } } });
      return;
    }

    setActionError('');
    setIsSendingConnect(true);
    try {
      await api.post('/contact-requests', {
        receiverId: flatmate.userId,
        message: introMessage.trim(),
      });
      setConnectionStatus({ status: 'pending', direction: 'sent' });
      setIntroMessage('');
    } catch (err) {
      setActionError(
        err.response?.data?.message || 'Unable to send connection request.'
      );
    } finally {
      setIsSendingConnect(false);
    }
  };

  if (isLoading) {
    return <LoadingState fullPage message="Loading flatmate profile..." />;
  }

  if (error || !flatmate) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <ErrorMessage message={error || 'Profile not found.'} />
        <div className="mt-6">
          <Link
            to="/flatmates"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#3F8178] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Find Flatmates</span>
          </Link>
        </div>
      </section>
    );
  }

  const avatarUrl = resolveMediaUrl(flatmate.profilePhoto);
  const compatibility = flatmate.compatibility;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/flatmates"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#172B4D]/80 hover:text-[#172B4D]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to flatmates</span>
        </Link>

        {!isOwnProfile && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={isSaved ? 'teal' : 'outline'}
              size="sm"
              onClick={handleToggleSave}
            >
              <Bookmark
                className="h-4 w-4"
                fill={isSaved ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>{isSaved ? 'Saved' : 'Save Profile'}</span>
            </Button>

            {isAuthenticated && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowReportModal(true)}
              >
                <Flag className="h-4 w-4 text-red-700" aria-hidden="true" />
                <span>Report</span>
              </Button>
            )}
          </div>
        )}
      </div>

      {actionError && (
        <div className="mb-6">
          <ErrorMessage
            message={actionError}
            onDismiss={() => setActionError('')}
          />
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Public Flatmate Profile */}
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={flatmate.firstName}
                  className="h-20 w-20 rounded-lg border border-[#172B4D]/15 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-[#172B4D] text-xl font-bold text-[#F7F6F2]">
                  {flatmate.firstName?.slice(0, 2).toUpperCase() || 'MF'}
                </div>
              )}

              <div>
                <h1 className="text-2xl font-bold text-[#172B4D]">
                  {flatmate.firstName}
                  {flatmate.age ? `, ${flatmate.age}` : ''}
                </h1>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#3F8178]">
                  <Briefcase className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {OCCUPATION_STATUS_LABELS[flatmate.workOrStudyStatus]} ·{' '}
                    {flatmate.occupation}
                  </span>
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#172B4D]/65">
                  <Lock className="h-3.5 w-3.5 text-[#3F8178]" aria-hidden="true" />
                  Contact details remain private until you connect and chat.
                </p>
              </div>
            </div>

            {flatmate.aboutMe && (
              <div className="mt-6 border-t border-[#172B4D]/10 pt-5">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#172B4D]/60">
                  About {flatmate.firstName}
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#172B4D]/85">
                  {flatmate.aboutMe}
                </p>
              </div>
            )}

            <div className="mt-6 grid gap-6 border-t border-[#172B4D]/10 pt-6 sm:grid-cols-2">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#172B4D]/60">
                  Preferred Bengaluru Areas &amp; Budget
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {flatmate.preferredLocations.map((loc) => (
                    <span
                      key={loc}
                      className="inline-flex items-center gap-1 rounded-md bg-[#F7F6F2] px-2.5 py-1 text-xs font-medium text-[#172B4D]"
                    >
                      <MapPin className="h-3 w-3 text-[#3F8178]" aria-hidden="true" />
                      {loc}
                    </span>
                  ))}
                </div>
                <p className="mt-4 text-sm text-[#172B4D]/80">
                  Monthly Budget:{' '}
                  <strong className="text-[#172B4D]">
                    ₹{Number(flatmate.minBudget).toLocaleString('en-IN')} – ₹
                    {Number(flatmate.maxBudget).toLocaleString('en-IN')}
                  </strong>
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#172B4D]/80">
                  <Calendar className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
                  Move-in:{' '}
                  <strong className="text-[#172B4D]">
                    {new Date(flatmate.preferredMoveInDate).toLocaleDateString(
                      'en-IN',
                      { day: 'numeric', month: 'short', year: 'numeric' }
                    )}
                  </strong>
                </p>
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#172B4D]/60">
                  Lifestyle &amp; Routine
                </h2>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-[#172B4D]/60">Food</dt>
                    <dd className="font-medium text-[#172B4D]">
                      {FOOD_LABELS[flatmate.foodPreference]}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#172B4D]/60">Smoking</dt>
                    <dd className="font-medium text-[#172B4D]">
                      {SMOKING_LABELS[flatmate.smokingPreference]}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#172B4D]/60">Sleep Schedule</dt>
                    <dd className="font-medium text-[#172B4D]">
                      {SLEEP_LABELS[flatmate.sleepingSchedule]}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#172B4D]/60">Cleanliness</dt>
                    <dd className="font-medium text-[#172B4D]">
                      {CLEANLINESS_LABELS[flatmate.cleanlinessPreference]}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          {/* Compatibility Breakdown */}
          {compatibility && (
            <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#172B4D]/10 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
                    Preference Comparison
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#172B4D]">
                    Compatibility Breakdown
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#3F8178]/30 bg-[#3F8178]/10 px-3.5 py-1.5 text-base font-bold text-[#3F8178]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {compatibility.overallPercentage}% Match
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#172B4D]/85">
                {compatibility.explanation}
              </p>

              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#3F8178]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Matching Preferences</span>
                  </h3>
                  {compatibility.matchingPreferences.length > 0 ? (
                    <ul className="mt-2.5 space-y-2 text-xs text-[#172B4D]/85">
                      {compatibility.matchingPreferences.map((item) => (
                        <li
                          key={item}
                          className="rounded bg-[#3F8178]/8 px-3 py-2"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-[#172B4D]/60">
                      No direct preference matches found.
                    </p>
                  )}
                </div>

                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#172B4D]/70">
                    <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    <span>Differences to Note</span>
                  </h3>
                  {compatibility.differences.length > 0 ? (
                    <ul className="mt-2.5 space-y-2 text-xs text-[#172B4D]/85">
                      {compatibility.differences.map((item) => (
                        <li
                          key={item}
                          className="rounded bg-[#F7F6F2] px-3 py-2"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-[#172B4D]/60">
                      No major preference differences detected.
                    </p>
                  )}
                </div>
              </div>

              <p className="mt-5 border-t border-[#172B4D]/10 pt-3 text-[11px] text-[#172B4D]/60">
                {compatibility.disclaimer}
              </p>
            </div>
          )}
        </div>

        {/* Right: Connect & Action Panel */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6">
            <h2 className="text-base font-semibold text-[#172B4D]">
              Connect with {flatmate.firstName}
            </h2>

            {isOwnProfile ? (
              <p className="mt-3 text-sm text-[#172B4D]/75">
                This is your public flatmate profile.{' '}
                <Link
                  to="/profile"
                  className="font-semibold text-[#3F8178] hover:underline"
                >
                  Edit your profile
                </Link>
              </p>
            ) : connectionStatus?.status === 'accepted' ? (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-[#172B4D]/80">
                  You are connected with {flatmate.firstName}. Start or continue
                  your conversation anytime.
                </p>
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => navigate('/messages')}
                >
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                  <span>Open Messages</span>
                </Button>
              </div>
            ) : connectionStatus?.status === 'pending' ? (
              <div className="mt-4 rounded-md border border-[#3F8178]/30 bg-[#3F8178]/10 p-3 text-xs text-[#172B4D]">
                {connectionStatus.direction === 'received' ? (
                  <>
                    {flatmate.firstName} sent you a connection request. Review it
                    in{' '}
                    <Link
                      to="/messages"
                      className="font-semibold text-[#3F8178] hover:underline"
                    >
                      Connections &amp; Chat
                    </Link>
                    .
                  </>
                ) : (
                  'Connection request sent. Waiting for acceptance before chat opens.'
                )}
              </div>
            ) : (
              <form onSubmit={handleConnect} className="mt-4 space-y-3">
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder={`Introduce yourself to ${flatmate.firstName}...`}
                  value={introMessage}
                  onChange={(e) => setIntroMessage(e.target.value)}
                  className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
                />
                <Button
                  type="submit"
                  variant="teal"
                  fullWidth
                  isLoading={isSendingConnect}
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isAuthenticated ? 'Send Connection Request' : 'Log in to Connect'}
                  </span>
                </Button>
              </form>
            )}

            {isAuthenticated && !viewerHasProfile && !isOwnProfile && (
              <p className="mt-4 border-t border-[#172B4D]/10 pt-3 text-xs text-[#172B4D]/70">
                Want to see your compatibility score?{' '}
                <Link
                  to="/profile"
                  className="font-semibold text-[#3F8178] hover:underline"
                >
                  Complete your profile
                </Link>
                .
              </p>
            )}
          </div>
        </aside>
      </div>

      <ReportModal
        isOpen={showReportModal}
        targetType="user"
        targetId={flatmate.userId}
        targetLabel={flatmate.firstName}
        onClose={() => setShowReportModal(false)}
      />
    </section>
  );
}

export default FlatmateDetailPage;
