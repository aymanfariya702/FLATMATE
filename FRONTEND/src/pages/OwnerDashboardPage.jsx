import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Check,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Inbox,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import Input from '../components/Input';
import LoadingState from '../components/LoadingState';
import {
  BENGALURU_AREAS,
  FURNISHING_LABELS,
  PROPERTY_AMENITIES,
  PROPERTY_TYPE_LABELS,
} from '../constants/bengaluru';
import api from '../services/api';
import { resolveMediaUrl } from '../utils/media';

const EMPTY_FORM = {
  title: '',
  description: '',
  propertyType: 'flat',
  furnishingStatus: 'semi_furnished',
  location: 'Indiranagar',
  address: '',
  monthlyRent: '',
  deposit: '',
  bedrooms: '1',
  amenities: [],
  availabilityStatus: 'available',
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

function OwnerDashboardPage() {
  const [summary, setSummary] = useState({
    total: 0,
    available: 0,
    occupied: 0,
    inactive: 0,
    pendingRequests: 0,
  });
  const [properties, setProperties] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'

  const [isLoading, setIsLoading] = useState(true);
  const [serverError, setServerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [existingImages, setExistingImages] = useState([]);
  const [newImageFiles, setNewImageFiles] = useState([]);
  const [newImagePreviews, setNewImagePreviews] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadOwnerData = useCallback(async () => {
    setIsLoading(true);
    setServerError('');
    try {
      const [propsRes, reqRes] = await Promise.all([
        api.get('/owner/properties'),
        api.get('/contact-requests/received'),
      ]);
      setSummary(
        propsRes.data.summary || {
          total: 0,
          available: 0,
          occupied: 0,
          inactive: 0,
          pendingRequests: 0,
        }
      );
      setProperties(propsRes.data.properties || []);
      setInquiries(reqRes.data.requests || []);
    } catch (error) {
      setServerError(
        error.response?.data?.message || 'Unable to load owner dashboard.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOwnerData();
  }, [loadOwnerData]);

  const filteredProperties = useMemo(() => {
    if (statusFilter === 'active') {
      return properties.filter((item) => item.availabilityStatus === 'available');
    }
    if (statusFilter === 'inactive') {
      return properties.filter((item) => item.availabilityStatus !== 'available');
    }
    return properties;
  }, [properties, statusFilter]);

  const resetForm = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setExistingImages([]);
    setNewImageFiles([]);
    setNewImagePreviews([]);
    setFieldErrors({});
    setShowForm(false);
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
    setSuccessMsg('');
    setServerError('');
  };

  const openEditForm = (property) => {
    setEditingId(property._id);
    setFormData({
      title: property.title || '',
      description: property.description || '',
      propertyType: property.propertyType || 'flat',
      furnishingStatus: property.furnishingStatus || 'semi_furnished',
      location: property.location || 'Indiranagar',
      address: property.address || '',
      monthlyRent: String(property.monthlyRent ?? ''),
      deposit: String(property.deposit ?? ''),
      bedrooms: String(property.bedrooms ?? '1'),
      amenities: property.amenities || [],
      availabilityStatus: property.availabilityStatus || 'available',
    });
    setExistingImages(property.images || []);
    setNewImageFiles([]);
    setNewImagePreviews([]);
    setFieldErrors({});
    setShowForm(true);
    setSuccessMsg('');
    setServerError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageSelect = (event) => {
    const selected = Array.from(event.target.files || []);
    if (selected.length === 0) return;

    const validFiles = [];
    for (const file of selected) {
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        setFieldErrors((prev) => ({
          ...prev,
          images: 'Only JPG, PNG, and WEBP image files are allowed.',
        }));
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setFieldErrors((prev) => ({
          ...prev,
          images: `File "${file.name}" exceeds the 5 MB image limit.`,
        }));
        return;
      }
      validFiles.push(file);
    }

    const totalCount =
      existingImages.length + newImageFiles.length + validFiles.length;
    if (totalCount > 8) {
      setFieldErrors((prev) => ({
        ...prev,
        images: 'You can attach up to 8 images per listing.',
      }));
      return;
    }

    setFieldErrors((prev) => ({ ...prev, images: undefined }));
    setNewImageFiles((prev) => [...prev, ...validFiles]);
    setNewImagePreviews((prev) => [
      ...prev,
      ...validFiles.map((file) => URL.createObjectURL(file)),
    ]);
  };

  const toggleAmenity = (amenity) => {
    setFormData((prev) => {
      const exists = prev.amenities.includes(amenity);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((item) => item !== amenity)
          : [...prev.amenities, amenity],
      };
    });
  };

  const validateForm = () => {
    const errors = {};
    if (formData.title.trim().length < 5) {
      errors.title = 'Property title must be at least 5 characters.';
    }
    if (formData.description.trim().length < 20) {
      errors.description = 'Description must be at least 20 characters.';
    }
    if (!formData.location.trim()) {
      errors.location = 'Select a Bengaluru location.';
    }
    if (!formData.address.trim()) {
      errors.address = 'Enter the property address.';
    }
    const rent = Number(formData.monthlyRent);
    if (Number.isNaN(rent) || rent < 500) {
      errors.monthlyRent = 'Monthly rent must be at least ₹500.';
    }
    const dep = Number(formData.deposit);
    if (Number.isNaN(dep) || dep < 0) {
      errors.deposit = 'Deposit cannot be negative.';
    }
    const beds = Number(formData.bedrooms);
    if (!Number.isInteger(beds) || beds < 0 || beds > 20) {
      errors.bedrooms = 'Bedrooms must be between 0 and 20.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    setSuccessMsg('');

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('title', formData.title.trim());
      payload.append('description', formData.description.trim());
      payload.append('propertyType', formData.propertyType);
      payload.append('furnishingStatus', formData.furnishingStatus);
      payload.append('location', formData.location.trim());
      payload.append('address', formData.address.trim());
      payload.append('monthlyRent', formData.monthlyRent);
      payload.append('deposit', formData.deposit);
      payload.append('bedrooms', formData.bedrooms);
      payload.append('amenities', JSON.stringify(formData.amenities));
      payload.append('availabilityStatus', formData.availabilityStatus);

      if (editingId) {
        payload.append('existingImages', JSON.stringify(existingImages));
      }

      newImageFiles.forEach((file) => {
        payload.append('images', file);
      });

      if (editingId) {
        await api.put(`/owner/properties/${editingId}`, payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setSuccessMsg('Property listing updated successfully.');
      } else {
        await api.post('/owner/properties', payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setSuccessMsg('New property listing added successfully.');
      }

      resetForm();
      await loadOwnerData();
    } catch (error) {
      setServerError(
        error.response?.data?.message || 'Unable to save property listing.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setIsDeleting(true);
    setServerError('');
    try {
      await api.delete(`/owner/properties/${deleteTarget._id}`);
      setSuccessMsg(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      await loadOwnerData();
    } catch (error) {
      setServerError(
        error.response?.data?.message || 'Unable to delete property.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <LoadingState fullPage message="Loading your owner dashboard..." />;
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
            Property Owner Dashboard
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[#172B4D]">
            Manage Your Bengaluru Listings
          </h1>
        </div>

        <Button
          variant={showForm ? 'outline' : 'teal'}
          onClick={() => (showForm ? resetForm() : openCreateForm())}
        >
          {showForm ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Close Form</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add New Property</span>
            </>
          )}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[#172B4D]/12 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-[#172B4D]/60">
            Total Listings
          </p>
          <p className="mt-2 text-2xl font-bold text-[#172B4D]">
            {summary.total}
          </p>
        </div>

        <div className="rounded-lg border border-[#172B4D]/12 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-[#3F8178]">
            Active / Available
          </p>
          <p className="mt-2 text-2xl font-bold text-[#3F8178]">
            {summary.available}
          </p>
        </div>

        <div className="rounded-lg border border-[#172B4D]/12 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-[#172B4D]/60">
            Occupied / Inactive
          </p>
          <p className="mt-2 text-2xl font-bold text-[#172B4D]">
            {summary.occupied + summary.inactive}
          </p>
        </div>

        <div className="rounded-lg border border-[#172B4D]/12 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-[#172B4D]/60">
            Pending Inquiries
          </p>
          <p className="mt-2 text-2xl font-bold text-[#172B4D]">
            {summary.pendingRequests}
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="mb-6 flex items-center gap-2 rounded-md border border-[#3F8178]/30 bg-[#3F8178]/10 px-4 py-3 text-sm font-medium text-[#172B4D]">
          <Check className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {serverError && (
        <div className="mb-6">
          <ErrorMessage
            message={serverError}
            onDismiss={() => setServerError('')}
          />
        </div>
      )}

      {/* Add / Edit Property Form */}
      {showForm && (
        <div className="mb-10 rounded-lg border border-[#172B4D]/15 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[#172B4D]">
            {editingId ? 'Edit Property Listing' : 'Add New Property Listing'}
          </h2>
          <p className="mt-1 text-sm text-[#172B4D]/70">
            Provide clear Bengaluru property details and upload up to 8 images (max 5 MB each).
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Property Title"
                  required
                  placeholder="e.g. Sunlit 2 BHK Apartment near Indiranagar Metro"
                  value={formData.title}
                  error={fieldErrors.title}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                />
              </div>

              <div>
                <label
                  htmlFor="owner-property-type"
                  className="mb-1.5 block text-sm font-medium text-[#172B4D]"
                >
                  Property Type <span className="text-[#3F8178]">*</span>
                </label>
                <select
                  id="owner-property-type"
                  value={formData.propertyType}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      propertyType: e.target.value,
                    }))
                  }
                  className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
                >
                  <option value="room">Private Room</option>
                  <option value="flat">Full Flat</option>
                  <option value="pg">PG / Co-living</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="owner-furnishing"
                  className="mb-1.5 block text-sm font-medium text-[#172B4D]"
                >
                  Furnishing Status <span className="text-[#3F8178]">*</span>
                </label>
                <select
                  id="owner-furnishing"
                  value={formData.furnishingStatus}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      furnishingStatus: e.target.value,
                    }))
                  }
                  className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
                >
                  <option value="furnished">Furnished</option>
                  <option value="semi_furnished">Semi-Furnished</option>
                  <option value="unfurnished">Unfurnished</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="owner-location"
                  className="mb-1.5 block text-sm font-medium text-[#172B4D]"
                >
                  Bengaluru Locality <span className="text-[#3F8178]">*</span>
                </label>
                <select
                  id="owner-location"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, location: e.target.value }))
                  }
                  className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
                >
                  {BENGALURU_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="owner-availability"
                  className="mb-1.5 block text-sm font-medium text-[#172B4D]"
                >
                  Availability Status <span className="text-[#3F8178]">*</span>
                </label>
                <select
                  id="owner-availability"
                  value={formData.availabilityStatus}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      availabilityStatus: e.target.value,
                    }))
                  }
                  className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
                >
                  <option value="available">Available</option>
                  <option value="occupied">Occupied</option>
                  <option value="inactive">Inactive (Hidden)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <Input
                  label="Full Street Address"
                  required
                  placeholder="e.g. 12th Main, HAL 2nd Stage, Indiranagar, Bengaluru"
                  value={formData.address}
                  error={fieldErrors.address}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, address: e.target.value }))
                  }
                />
              </div>

              <Input
                label="Monthly Rent (₹)"
                type="number"
                min={500}
                required
                value={formData.monthlyRent}
                error={fieldErrors.monthlyRent}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, monthlyRent: e.target.value }))
                }
              />

              <Input
                label="Security Deposit (₹)"
                type="number"
                min={0}
                required
                value={formData.deposit}
                error={fieldErrors.deposit}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, deposit: e.target.value }))
                }
              />

              <Input
                label="Number of Bedrooms (0 for Studio / Shared)"
                type="number"
                min={0}
                max={20}
                required
                value={formData.bedrooms}
                error={fieldErrors.bedrooms}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, bedrooms: e.target.value }))
                }
              />
            </div>

            <div>
              <label
                htmlFor="owner-description"
                className="mb-1.5 block text-sm font-medium text-[#172B4D]"
              >
                Property Description <span className="text-[#3F8178]">*</span>
              </label>
              <textarea
                id="owner-description"
                rows={4}
                placeholder="Describe the room/flat layout, nearby landmarks, rules, and included utilities (min 20 chars)..."
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
              />
              {fieldErrors.description && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {fieldErrors.description}
                </p>
              )}
            </div>

            <div>
              <span className="mb-2 block text-sm font-medium text-[#172B4D]">
                Amenities
              </span>
              <div className="flex flex-wrap gap-2">
                {PROPERTY_AMENITIES.map((amenity) => {
                  const selected = formData.amenities.includes(amenity);
                  return (
                    <button
                      key={amenity}
                      type="button"
                      onClick={() => toggleAmenity(amenity)}
                      className={[
                        'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                        selected
                          ? 'border-[#3F8178] bg-[#3F8178] text-white'
                          : 'border-[#172B4D]/20 bg-white text-[#172B4D] hover:border-[#172B4D]',
                      ].join(' ')}
                    >
                      {amenity}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-sm font-medium text-[#172B4D]">
                Property Images
              </span>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#172B4D]/25 bg-[#F7F6F2] px-4 py-2.5 text-xs font-medium text-[#172B4D] hover:border-[#172B4D]">
                <ImagePlus className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
                <span>Select Photos (JPG, PNG, WEBP · Max 5 MB each)</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageSelect}
                  className="sr-only"
                />
              </label>

              {fieldErrors.images && (
                <p className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.images}
                </p>
              )}

              {(existingImages.length > 0 || newImagePreviews.length > 0) && (
                <div className="mt-3 flex flex-wrap gap-3">
                  {existingImages.map((imgPath) => (
                    <div
                      key={imgPath}
                      className="relative h-20 w-28 overflow-hidden rounded-md border border-[#172B4D]/15"
                    >
                      <img
                        src={resolveMediaUrl(imgPath)}
                        alt="Existing property"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setExistingImages((prev) =>
                            prev.filter((item) => item !== imgPath)
                          )
                        }
                        aria-label="Remove existing image"
                        className="absolute right-1 top-1 rounded bg-[#172B4D]/80 p-1 text-white hover:bg-[#172B4D]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}

                  {newImagePreviews.map((previewUrl, idx) => (
                    <div
                      key={previewUrl}
                      className="relative h-20 w-28 overflow-hidden rounded-md border border-[#3F8178]/40"
                    >
                      <img
                        src={previewUrl}
                        alt="New upload preview"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setNewImageFiles((prev) =>
                            prev.filter((_, i) => i !== idx)
                          );
                          setNewImagePreviews((prev) =>
                            prev.filter((_, i) => i !== idx)
                          );
                        }}
                        aria-label="Remove selected image"
                        className="absolute right-1 top-1 rounded bg-[#172B4D]/80 p-1 text-white hover:bg-[#172B4D]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[#172B4D]/10 pt-5">
              <Button variant="outline" onClick={resetForm}>
                Cancel
              </Button>
              <Button type="submit" variant="teal" isLoading={isSubmitting}>
                {editingId ? 'Save Changes' : 'Publish Property'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Listings Management Table/Cards */}
      <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6">
        <div className="mb-6 flex flex-col justify-between gap-3 border-b border-[#172B4D]/10 pb-4 sm:flex-row sm:items-center">
          <h2 className="text-lg font-bold text-[#172B4D]">Your Listings</h2>
          <div className="flex gap-2">
            {[
              { id: 'all', label: `All (${properties.length})` },
              { id: 'active', label: `Active (${summary.available})` },
              {
                id: 'inactive',
                label: `Occupied / Inactive (${summary.occupied + summary.inactive})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={[
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  statusFilter === tab.id
                    ? 'bg-[#172B4D] text-[#F7F6F2]'
                    : 'bg-[#F7F6F2] text-[#172B4D]/80 hover:text-[#172B4D]',
                ].join(' ')}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredProperties.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No listings in this view"
            description="Add your first room, flat, or PG in Bengaluru to start receiving tenant inquiries."
            actionLabel="Add New Property"
            onAction={openCreateForm}
          />
        ) : (
          <div className="space-y-4">
            {filteredProperties.map((property) => {
              const thumb = resolveMediaUrl(property.images?.[0]);
              const isAvailable = property.availabilityStatus === 'available';

              return (
                <div
                  key={property._id}
                  className="flex flex-col justify-between gap-4 rounded-lg border border-[#172B4D]/12 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    <div className="h-20 w-28 shrink-0 overflow-hidden rounded-md bg-[#F7F6F2]">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={property.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#172B4D]/35">
                          <Building2 className="h-6 w-6" />
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-[#172B4D]">
                          {property.title}
                        </h3>
                        <span
                          className={[
                            'inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium capitalize',
                            isAvailable
                              ? 'border-[#3F8178]/30 bg-[#3F8178]/10 text-[#3F8178]'
                              : 'border-[#172B4D]/20 bg-[#F7F6F2] text-[#172B4D]/75',
                          ].join(' ')}
                        >
                          {isAvailable ? (
                            <Eye className="h-3 w-3" />
                          ) : (
                            <EyeOff className="h-3 w-3" />
                          )}
                          {property.availabilityStatus}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-[#172B4D]/75">
                        {PROPERTY_TYPE_LABELS[property.propertyType]} ·{' '}
                        {FURNISHING_LABELS[property.furnishingStatus]} ·{' '}
                        {property.location}, Bengaluru
                      </p>

                      <p className="mt-1.5 text-sm font-bold text-[#172B4D]">
                        ₹{Number(property.monthlyRent).toLocaleString('en-IN')}/mo
                        <span className="ml-2 text-xs font-normal text-[#172B4D]/65">
                          Deposit: ₹{Number(property.deposit).toLocaleString('en-IN')}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isAvailable && (
                      <Link
                        to={`/accommodation/${property._id}`}
                        className="rounded-md border border-[#172B4D]/20 px-3 py-1.5 text-xs font-medium text-[#172B4D] hover:border-[#172B4D]"
                      >
                        Preview
                      </Link>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditForm(property)}
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteTarget(property)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Incoming Contact Requests */}
      <div className="mt-8 rounded-lg border border-[#172B4D]/12 bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <Inbox className="h-5 w-5 text-[#3F8178]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[#172B4D]">
            Incoming Inquiries ({inquiries.length})
          </h2>
        </div>

        {inquiries.length === 0 ? (
          <p className="text-sm text-[#172B4D]/70">
            No contact inquiries received yet.
          </p>
        ) : (
          <div className="space-y-3">
            {inquiries.map((reqItem) => (
              <div
                key={reqItem._id}
                className="rounded-md border border-[#172B4D]/10 bg-[#F7F6F2]/55 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-[#172B4D]">
                    {reqItem.sender?.fullName || 'Interested Seeker'}
                  </strong>
                  <span className="rounded bg-white px-2 py-0.5 text-xs font-medium capitalize text-[#3F8178]">
                    {reqItem.status}
                  </span>
                </div>
                {reqItem.property && (
                  <p className="mt-1 text-xs text-[#172B4D]/70">
                    Property: {reqItem.property.title} ({reqItem.property.location})
                  </p>
                )}
                {reqItem.message && (
                  <p className="mt-2 text-xs leading-relaxed text-[#172B4D]/85">
                    &ldquo;{reqItem.message}&rdquo;
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete property listing?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? It will be permanently removed from public search results.`}
        confirmLabel="Delete Property"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}

export default OwnerDashboardPage;
