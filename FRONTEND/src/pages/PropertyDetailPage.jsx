import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BedDouble,
  Bookmark,
  Building2,
  Check,
  Flag,
  MapPin,
  Send,
  ShieldCheck,
  User,
} from 'lucide-react';
import Button from '../components/Button';
import ErrorMessage from '../components/ErrorMessage';
import LoadingState from '../components/LoadingState';
import ReportModal from '../components/ReportModal';
import {
  FURNISHING_LABELS,
  PROPERTY_TYPE_LABELS,
} from '../constants/bengaluru';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { resolveMediaUrl } from '../utils/media';

function PropertyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [property, setProperty] = useState(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [isSaved, setIsSaved] = useState(false);

  const [contactNote, setContactNote] = useState('');
  const [isSendingContact, setIsSendingContact] = useState(false);
  const [contactSent, setContactSent] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);

  useEffect(() => {
    let active = true;

    const loadProperty = async () => {
      setIsLoading(true);
      setError('');
      try {
        const res = await api.get(`/properties/${id}`);
        if (!active) return;
        setProperty(res.data.property);
        setSelectedImageIdx(0);

        if (isAuthenticated) {
          try {
            const savedRes = await api.get('/properties/saved');
            if (active) {
              setIsSaved((savedRes.data.savedIds || []).includes(id));
            }
          } catch {
            // Ignore wishlist check failure
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              'Property not found or no longer available.'
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadProperty();
    return () => {
      active = false;
    };
  }, [id, isAuthenticated]);

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/accommodation/${id}` } } });
      return;
    }

    setActionError('');
    try {
      if (isSaved) {
        await api.delete(`/properties/${id}/save`);
        setIsSaved(false);
      } else {
        await api.post(`/properties/${id}/save`);
        setIsSaved(true);
      }
    } catch (err) {
      setActionError(
        err.response?.data?.message || 'Unable to update wishlist.'
      );
    }
  };

  const handleContactOwner = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/accommodation/${id}` } } });
      return;
    }

    setActionError('');
    setIsSendingContact(true);
    try {
      await api.post('/contact-requests', {
        propertyId: property._id,
        message: contactNote.trim(),
      });
      setContactSent(true);
      setContactNote('');
    } catch (err) {
      setActionError(
        err.response?.data?.message || 'Unable to send contact request.'
      );
    } finally {
      setIsSendingContact(false);
    }
  };

  if (isLoading) {
    return <LoadingState fullPage message="Loading property details..." />;
  }

  if (error || !property) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <ErrorMessage message={error || 'Property not found.'} />
        <div className="mt-6">
          <Link
            to="/accommodation"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#3F8178] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to all accommodation</span>
          </Link>
        </div>
      </section>
    );
  }

  const images = property.images || [];
  const activeImage = resolveMediaUrl(images[selectedImageIdx]);
  const isOwnListing = user && property.owner?._id === user.id;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/accommodation"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#172B4D]/80 hover:text-[#172B4D]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to listings</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={isSaved ? 'teal' : 'outline'}
            size="sm"
            onClick={handleToggleWishlist}
          >
            <span className="inline-flex items-center gap-1.5">
              <Bookmark
                className="h-4 w-4"
                fill={isSaved ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>{isSaved ? 'Saved to Wishlist' : 'Save Property'}</span>
            </span>
          </Button>

          {isAuthenticated && !isOwnListing && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowReportModal(true)}
            >
              <span className="inline-flex items-center gap-1.5">
                <Flag className="h-4 w-4 text-red-700" aria-hidden="true" />
                <span>Report</span>
              </span>
            </Button>
          )}
        </div>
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
        {/* Left: Images & Details */}
        <div className="space-y-6 lg:col-span-8">
          <div className="overflow-hidden rounded-lg border border-[#172B4D]/12 bg-white">
            <div className="aspect-[16/9] w-full bg-[#172B4D]/5">
              {activeImage ? (
                <img
                  src={activeImage}
                  alt={`${property.title} photo ${selectedImageIdx + 1}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#172B4D]/40">
                  <Building2 className="h-10 w-10" aria-hidden="true" />
                  <span className="text-xs font-medium">No photos uploaded</span>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto border-t border-[#172B4D]/10 p-3">
                {images.map((img, idx) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={[
                      'h-16 w-24 shrink-0 overflow-hidden rounded border transition-opacity cursor-pointer',
                      idx === selectedImageIdx
                        ? 'border-[#3F8178] ring-2 ring-[#3F8178]/40'
                        : 'border-[#172B4D]/15 opacity-75 hover:opacity-100',
                    ].join(' ')}
                  >
                    <img
                      src={resolveMediaUrl(img)}
                      alt={`Thumbnail ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#172B4D] px-2.5 py-1 text-xs font-medium text-[#F7F6F2]">
                {PROPERTY_TYPE_LABELS[property.propertyType] || property.propertyType}
              </span>
              <span className="rounded border border-[#3F8178]/30 bg-[#3F8178]/10 px-2.5 py-1 text-xs font-medium capitalize text-[#3F8178]">
                {property.availabilityStatus}
              </span>
              {property.furnishingStatus && (
                <span className="rounded bg-[#F7F6F2] px-2.5 py-1 text-xs font-medium text-[#172B4D]">
                  {FURNISHING_LABELS[property.furnishingStatus] ||
                    property.furnishingStatus}
                </span>
              )}
            </div>

            <h1 className="mt-4 text-2xl font-bold text-[#172B4D] sm:text-3xl">
              {property.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#172B4D]/80">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
                {property.location}, Bengaluru
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BedDouble className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
                {property.bedrooms === 0
                  ? 'Studio / Shared Room'
                  : `${property.bedrooms} Bedroom${property.bedrooms > 1 ? 's' : ''}`}
              </span>
            </div>

            <p className="mt-2 text-xs text-[#172B4D]/65">
              Address: {property.address}
            </p>

            <div className="mt-6 border-t border-[#172B4D]/10 pt-6">
              <h2 className="text-base font-semibold text-[#172B4D]">
                About this property
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#172B4D]/80">
                {property.description}
              </p>
            </div>

            <div className="mt-6 border-t border-[#172B4D]/10 pt-6">
              <h2 className="text-base font-semibold text-[#172B4D]">Amenities</h2>
              {property.amenities?.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {property.amenities.map((item) => (
                    <span
                      key={item}
                      className="rounded-md bg-[#F7F6F2] px-3 py-1.5 text-xs font-medium text-[#172B4D]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-[#172B4D]/65">
                  No specific amenities listed.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right: Rent, Public Owner Info & Contact Owner */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#172B4D]/60">
              Monthly Rent
            </p>
            <p className="mt-1 text-3xl font-bold text-[#172B4D]">
              ₹{Number(property.monthlyRent).toLocaleString('en-IN')}
              <span className="text-sm font-normal text-[#172B4D]/60"> / month</span>
            </p>

            <div className="mt-4 flex items-center justify-between border-t border-[#172B4D]/10 pt-4 text-sm">
              <span className="text-[#172B4D]/75">Security Deposit</span>
              <strong className="text-[#172B4D]">
                ₹{Number(property.deposit).toLocaleString('en-IN')}
              </strong>
            </div>
          </div>

          <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6">
            <h2 className="text-sm font-semibold text-[#172B4D]">
              Property Owner
            </h2>

            <div className="mt-4 flex items-center gap-3">
              {property.owner?.profilePhoto ? (
                <img
                  src={resolveMediaUrl(property.owner.profilePhoto)}
                  alt={property.owner.fullName}
                  className="h-12 w-12 rounded-md border border-[#172B4D]/15 object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-md bg-[#172B4D] text-sm font-semibold text-[#F7F6F2]">
                  <User className="h-5 w-5" />
                </div>
              )}

              <div>
                <p className="font-semibold text-[#172B4D]">
                  {property.owner?.fullName || 'Property Owner'}
                </p>
                <p className="inline-flex items-center gap-1 text-xs text-[#3F8178]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Registered Host</span>
                </p>
              </div>
            </div>

            {isOwnListing ? (
              <div className="mt-5 rounded-md bg-[#F7F6F2] p-3 text-xs text-[#172B4D]/80">
                This is your property listing. Manage it from your{' '}
                <Link
                  to="/owner/dashboard"
                  className="font-semibold text-[#3F8178] hover:underline"
                >
                  Owner Dashboard
                </Link>
                .
              </div>
            ) : contactSent ? (
              <div className="mt-5 flex items-start gap-2 rounded-md border border-[#3F8178]/30 bg-[#3F8178]/10 p-3 text-xs text-[#172B4D]">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#3F8178]" />
                <span>
                  Your contact request has been sent to the owner. They can review
                  your inquiry from their dashboard.
                </span>
              </div>
            ) : (
              <form onSubmit={handleContactOwner} className="mt-5 space-y-3">
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder="Introduce yourself and ask about visiting or move-in availability..."
                  value={contactNote}
                  onChange={(e) => setContactNote(e.target.value)}
                  className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
                />
                <Button
                  type="submit"
                  variant="teal"
                  fullWidth
                  isLoading={isSendingContact}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isAuthenticated
                      ? 'Contact Owner'
                      : 'Log in to Contact Owner'}
                  </span>
                </Button>
              </form>
            )}
          </div>
        </aside>
      </div>

      <ReportModal
        isOpen={showReportModal}
        targetType="property"
        targetId={property._id}
        targetLabel={property.title || 'this listing'}
        onClose={() => setShowReportModal(false)}
      />
    </section>
  );
}

export default PropertyDetailPage;
