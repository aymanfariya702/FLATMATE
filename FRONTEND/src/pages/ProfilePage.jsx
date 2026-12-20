import { useEffect, useState } from 'react';
import {
  Calendar,
  Camera,
  Check,
  Edit3,
  Lock,
  MapPin,
  Sparkles,
  User,
} from 'lucide-react';
import Button from '../components/Button';
import ErrorMessage from '../components/ErrorMessage';
import Input from '../components/Input';
import LoadingState from '../components/LoadingState';
import {
  BENGALURU_AREAS,
  CLEANLINESS_LABELS,
  FOOD_LABELS,
  OCCUPATION_STATUS_LABELS,
  SLEEP_LABELS,
  SMOKING_LABELS,
} from '../constants/bengaluru';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { resolveMediaUrl } from '../utils/media';

const STEPS = [
  { id: 1, title: 'Personal Info & Photo' },
  { id: 2, title: 'Bengaluru Areas & Budget' },
  { id: 3, title: 'Lifestyle & Move-in' },
];

const INITIAL_FORM = {
  fullName: '',
  age: '',
  workOrStudyStatus: 'working',
  occupation: '',
  aboutMe: '',
  preferredLocations: [],
  minBudget: '10000',
  maxBudget: '20000',
  foodPreference: 'no_preference',
  smokingPreference: 'non_smoker',
  sleepingSchedule: 'flexible',
  cleanlinessPreference: 'moderate',
  preferredMoveInDate: '',
};

function ProfilePage() {
  const { refreshSession } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);

  const [profileUser, setProfileUser] = useState(null);
  const [savedProfile, setSavedProfile] = useState(null);

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      setIsLoading(true);
      setServerError('');
      try {
        const res = await api.get('/profile/me');
        if (!active) return;

        const { user, profile } = res.data;
        setProfileUser(user);
        setSavedProfile(profile);

        setFormData({
          fullName: user?.fullName || '',
          age: user?.age ? String(user.age) : '',
          workOrStudyStatus: profile?.workOrStudyStatus || 'working',
          occupation: profile?.occupation || '',
          aboutMe: profile?.aboutMe || '',
          preferredLocations: profile?.preferredLocations || [],
          minBudget: profile?.minBudget ? String(profile.minBudget) : '10000',
          maxBudget: profile?.maxBudget ? String(profile.maxBudget) : '20000',
          foodPreference: profile?.foodPreference || 'no_preference',
          smokingPreference: profile?.smokingPreference || 'non_smoker',
          sleepingSchedule: profile?.sleepingSchedule || 'flexible',
          cleanlinessPreference: profile?.cleanlinessPreference || 'moderate',
          preferredMoveInDate: profile?.preferredMoveInDate
            ? new Date(profile.preferredMoveInDate).toISOString().slice(0, 10)
            : '',
        });

        setPhotoPreview(resolveMediaUrl(user?.profilePhoto));
        setIsEditing(!profile);
      } catch (error) {
        if (active) {
          setServerError(
            error.response?.data?.message || 'Unable to load your profile.'
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        profilePhoto: 'Only JPG, PNG, or WEBP images are allowed.',
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((prev) => ({
        ...prev,
        profilePhoto: 'Profile picture must be 5 MB or smaller.',
      }));
      return;
    }

    setFieldErrors((prev) => ({ ...prev, profilePhoto: undefined }));
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const toggleLocation = (area) => {
    setFormData((prev) => {
      const exists = prev.preferredLocations.includes(area);
      const next = exists
        ? prev.preferredLocations.filter((loc) => loc !== area)
        : [...prev.preferredLocations, area];
      return { ...prev, preferredLocations: next };
    });
  };

  const validateStep = (step) => {
    const errors = {};

    if (step === 1 || step === 'all') {
      if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
        errors.fullName = 'Full name must be at least 2 characters.';
      }
      const ageNum = Number(formData.age);
      if (!Number.isInteger(ageNum) || ageNum < 18 || ageNum > 100) {
        errors.age = 'You must be at least 18 years old (18–100).';
      }
      if (!formData.occupation.trim()) {
        errors.occupation = 'Please enter your role, company, or college.';
      }
    }

    if (step === 2 || step === 'all') {
      if (formData.preferredLocations.length === 0) {
        errors.preferredLocations = 'Select at least one Bengaluru area.';
      }
      const minB = Number(formData.minBudget);
      const maxB = Number(formData.maxBudget);
      if (Number.isNaN(minB) || minB < 1000) {
        errors.minBudget = 'Minimum budget must be at least ₹1,000.';
      }
      if (Number.isNaN(maxB) || maxB < minB) {
        errors.maxBudget = 'Maximum budget must be >= minimum budget.';
      }
    }

    if (step === 3 || step === 'all') {
      if (!formData.preferredMoveInDate) {
        errors.preferredMoveInDate = 'Please select a preferred move-in date.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextStep = () => {
    setServerError('');
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(3, prev + 1));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    setSuccessMessage('');

    if (!validateStep('all')) return;

    setIsSaving(true);
    try {
      const payload = new FormData();
      payload.append('fullName', formData.fullName.trim());
      payload.append('age', formData.age);
      payload.append('workOrStudyStatus', formData.workOrStudyStatus);
      payload.append('occupation', formData.occupation.trim());
      payload.append('aboutMe', formData.aboutMe.trim());
      payload.append(
        'preferredLocations',
        JSON.stringify(formData.preferredLocations)
      );
      payload.append('minBudget', formData.minBudget);
      payload.append('maxBudget', formData.maxBudget);
      payload.append('foodPreference', formData.foodPreference);
      payload.append('smokingPreference', formData.smokingPreference);
      payload.append('sleepingSchedule', formData.sleepingSchedule);
      payload.append('cleanlinessPreference', formData.cleanlinessPreference);
      payload.append('preferredMoveInDate', formData.preferredMoveInDate);

      if (photoFile) {
        payload.append('profilePhoto', photoFile);
      }

      const res = await api.put('/profile/me', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setProfileUser(res.data.user);
      setSavedProfile(res.data.profile);
      setPhotoFile(null);
      setPhotoPreview(resolveMediaUrl(res.data.user?.profilePhoto));
      setSuccessMessage('Your profile and flatmate preferences have been saved.');
      setIsEditing(false);
      setCurrentStep(1);
      await refreshSession();
    } catch (error) {
      setServerError(
        error.response?.data?.message || 'Could not save your profile.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <LoadingState fullPage message="Loading your profile..." />;
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
            FlatMate Profile
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#172B4D] sm:text-3xl">
            {savedProfile && !isEditing
              ? 'Your Profile & Flatmate Preferences'
              : 'Set Up Your FlatMate Profile'}
          </h1>
        </div>

        {savedProfile && (
          <Button
            variant={isEditing ? 'outline' : 'primary'}
            size="sm"
            onClick={() => {
              setIsEditing((prev) => !prev);
              setCurrentStep(1);
              setServerError('');
              setSuccessMessage('');
            }}
          >
            <Edit3 className="h-4 w-4" aria-hidden="true" />
            <span>{isEditing ? 'View Saved Profile' : 'Edit Profile'}</span>
          </Button>
        )}
      </div>

      {successMessage && (
        <div className="mb-5 flex items-center gap-2 rounded-md border border-[#3F8178]/30 bg-[#3F8178]/10 px-4 py-3 text-sm font-medium text-[#172B4D]">
          <Check className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      {serverError && (
        <div className="mb-5">
          <ErrorMessage
            message={serverError}
            onDismiss={() => setServerError('')}
          />
        </div>
      )}

      {!isEditing && savedProfile ? (
        <div className="space-y-6">
          <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt={profileUser?.fullName}
                  className="h-20 w-20 rounded-lg border border-[#172B4D]/15 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-[#172B4D] text-xl font-bold text-[#F7F6F2]">
                  {profileUser?.fullName?.slice(0, 2).toUpperCase() || 'MF'}
                </div>
              )}

              <div>
                <h2 className="text-xl font-bold text-[#172B4D]">
                  {profileUser?.fullName}
                  {profileUser?.age ? `, ${profileUser.age}` : ''}
                </h2>
                <p className="mt-1 text-sm font-medium text-[#3F8178]">
                  {OCCUPATION_STATUS_LABELS[savedProfile.workOrStudyStatus]} ·{' '}
                  {savedProfile.occupation}
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded bg-[#F7F6F2] px-2.5 py-1 text-xs text-[#172B4D]/75">
                  <Lock className="h-3.5 w-3.5 text-[#3F8178]" aria-hidden="true" />
                  Personal contact details ({profileUser?.email}) are kept private by default.
                </p>
              </div>
            </div>

            {savedProfile.aboutMe && (
              <div className="mt-6 border-t border-[#172B4D]/10 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#172B4D]/60">
                  About Me
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#172B4D]/85">
                  {savedProfile.aboutMe}
                </p>
              </div>
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#172B4D]">
                <MapPin className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
                <span>Bengaluru Areas &amp; Budget</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {savedProfile.preferredLocations.map((area) => (
                  <span
                    key={area}
                    className="rounded-md bg-[#F7F6F2] px-3 py-1 text-xs font-medium text-[#172B4D]"
                  >
                    {area}
                  </span>
                ))}
              </div>

              <p className="mt-4 text-sm text-[#172B4D]/80">
                Monthly Budget:{' '}
                <strong className="text-[#172B4D]">
                  ₹{Number(savedProfile.minBudget).toLocaleString('en-IN')} – ₹
                  {Number(savedProfile.maxBudget).toLocaleString('en-IN')}
                </strong>
              </p>

              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#172B4D]/80">
                <Calendar className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
                Move-in:{' '}
                <strong className="text-[#172B4D]">
                  {new Date(savedProfile.preferredMoveInDate).toLocaleDateString(
                    'en-IN',
                    { day: 'numeric', month: 'short', year: 'numeric' }
                  )}
                </strong>
              </p>
            </div>

            <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#172B4D]">
                <Sparkles className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
                <span>Lifestyle Preferences</span>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-[#172B4D]/60">Food</dt>
                  <dd className="font-medium text-[#172B4D]">
                    {FOOD_LABELS[savedProfile.foodPreference]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#172B4D]/60">Smoking</dt>
                  <dd className="font-medium text-[#172B4D]">
                    {SMOKING_LABELS[savedProfile.smokingPreference]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#172B4D]/60">Sleeping Schedule</dt>
                  <dd className="font-medium text-[#172B4D]">
                    {SLEEP_LABELS[savedProfile.sleepingSchedule]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#172B4D]/60">Cleanliness</dt>
                  <dd className="font-medium text-[#172B4D]">
                    {CLEANLINESS_LABELS[savedProfile.cleanlinessPreference]}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6 sm:p-8">
          {/* Step Progress Bar */}
          <div className="mb-8 grid gap-3 border-b border-[#172B4D]/10 pb-6 sm:grid-cols-3">
            {STEPS.map((step) => {
              const isCurrent = currentStep === step.id;
              const isDone = currentStep > step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    if (step.id < currentStep || validateStep(currentStep)) {
                      setCurrentStep(step.id);
                    }
                  }}
                  className={[
                    'flex items-center gap-3 rounded-md border p-3 text-left transition-colors cursor-pointer',
                    isCurrent
                      ? 'border-[#3F8178] bg-[#3F8178]/8'
                      : isDone
                        ? 'border-[#172B4D]/20 bg-[#F7F6F2]'
                        : 'border-[#172B4D]/10 bg-white opacity-75',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold',
                      isCurrent || isDone
                        ? 'bg-[#172B4D] text-[#F7F6F2]'
                        : 'bg-[#F7F6F2] text-[#172B4D]',
                    ].join(' ')}
                  >
                    {isDone ? <Check className="h-4 w-4" /> : step.id}
                  </span>
                  <span className="text-xs font-semibold text-[#172B4D]">
                    {step.title}
                  </span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {currentStep === 1 && (
              <div className="space-y-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Profile preview"
                      className="h-20 w-20 rounded-lg border border-[#172B4D]/15 object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-[#F7F6F2] text-[#172B4D]/50">
                      <User className="h-8 w-8" />
                    </div>
                  )}

                  <div>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#172B4D]/25 bg-white px-3.5 py-2 text-xs font-medium text-[#172B4D] hover:border-[#172B4D]">
                      <Camera className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
                      <span>Upload Profile Picture</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePhotoChange}
                        className="sr-only"
                      />
                    </label>
                    <p className="mt-1.5 text-xs text-[#172B4D]/60">
                      JPG, PNG, or WEBP up to 5 MB.
                    </p>
                    {fieldErrors.profilePhoto && (
                      <p className="mt-1 text-xs font-medium text-red-700">
                        {fieldErrors.profilePhoto}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Full Name"
                    required
                    value={formData.fullName}
                    error={fieldErrors.fullName}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, fullName: e.target.value }))
                    }
                  />
                  <Input
                    label="Age (18+)"
                    type="number"
                    min={18}
                    max={100}
                    required
                    placeholder="e.g. 24"
                    value={formData.age}
                    error={fieldErrors.age}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, age: e.target.value }))
                    }
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="workOrStudyStatus"
                      className="mb-1.5 block text-sm font-medium text-[#172B4D]"
                    >
                      Occupation Type <span className="text-[#3F8178]">*</span>
                    </label>
                    <select
                      id="workOrStudyStatus"
                      value={formData.workOrStudyStatus}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          workOrStudyStatus: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
                    >
                      <option value="working">Working Professional</option>
                      <option value="studying">Student</option>
                      <option value="both">Both (Working &amp; Studying)</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <Input
                    label="Role / Company or College"
                    required
                    placeholder="e.g. Software Engineer / Christ University"
                    value={formData.occupation}
                    error={fieldErrors.occupation}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        occupation: e.target.value,
                      }))
                    }
                  />
                </div>

                <div>
                  <label
                    htmlFor="aboutMe"
                    className="mb-1.5 block text-sm font-medium text-[#172B4D]"
                  >
                    About Me
                  </label>
                  <textarea
                    id="aboutMe"
                    rows={4}
                    maxLength={1000}
                    placeholder="Share a brief intro about your routine, work hours, and what kind of home environment you prefer..."
                    value={formData.aboutMe}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, aboutMe: e.target.value }))
                    }
                    className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
                  />
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-6">
                <div>
                  <span className="mb-2 block text-sm font-medium text-[#172B4D]">
                    Preferred Bengaluru Areas <span className="text-[#3F8178]">*</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {BENGALURU_AREAS.map((area) => {
                      const selected = formData.preferredLocations.includes(area);
                      return (
                        <button
                          key={area}
                          type="button"
                          onClick={() => toggleLocation(area)}
                          className={[
                            'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                            selected
                              ? 'border-[#3F8178] bg-[#3F8178] text-white'
                              : 'border-[#172B4D]/20 bg-white text-[#172B4D] hover:border-[#172B4D]',
                          ].join(' ')}
                        >
                          {area}
                        </button>
                      );
                    })}
                  </div>
                  {fieldErrors.preferredLocations && (
                    <p className="mt-2 text-xs font-medium text-red-700">
                      {fieldErrors.preferredLocations}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Minimum Monthly Budget (₹)"
                    type="number"
                    min={1000}
                    step={500}
                    required
                    value={formData.minBudget}
                    error={fieldErrors.minBudget}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        minBudget: e.target.value,
                      }))
                    }
                  />
                  <Input
                    label="Maximum Monthly Budget (₹)"
                    type="number"
                    min={1000}
                    step={500}
                    required
                    value={formData.maxBudget}
                    error={fieldErrors.maxBudget}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        maxBudget: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="foodPreference"
                    className="mb-1.5 block text-sm font-medium text-[#172B4D]"
                  >
                    Food Preference
                  </label>
                  <select
                    id="foodPreference"
                    value={formData.foodPreference}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        foodPreference: e.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
                  >
                    <option value="veg">Vegetarian</option>
                    <option value="non_veg">Non-Vegetarian</option>
                    <option value="eggetarian">Eggetarian</option>
                    <option value="vegan">Vegan</option>
                    <option value="no_preference">No Preference</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="smokingPreference"
                    className="mb-1.5 block text-sm font-medium text-[#172B4D]"
                  >
                    Smoking Preference
                  </label>
                  <select
                    id="smokingPreference"
                    value={formData.smokingPreference}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        smokingPreference: e.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
                  >
                    <option value="non_smoker">Non-smoker</option>
                    <option value="occasional">Occasional</option>
                    <option value="smoker">Smoker</option>
                    <option value="no_preference">No Preference</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sleepingSchedule"
                    className="mb-1.5 block text-sm font-medium text-[#172B4D]"
                  >
                    Sleeping Schedule
                  </label>
                  <select
                    id="sleepingSchedule"
                    value={formData.sleepingSchedule}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        sleepingSchedule: e.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
                  >
                    <option value="early_bird">Early Bird</option>
                    <option value="night_owl">Night Owl</option>
                    <option value="flexible">Flexible</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="cleanlinessPreference"
                    className="mb-1.5 block text-sm font-medium text-[#172B4D]"
                  >
                    Cleanliness Preference
                  </label>
                  <select
                    id="cleanlinessPreference"
                    value={formData.cleanlinessPreference}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        cleanlinessPreference: e.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
                  >
                    <option value="very_tidy">Very Tidy</option>
                    <option value="moderate">Moderate</option>
                    <option value="relaxed">Relaxed</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <Input
                    label="Preferred Move-in Date"
                    type="date"
                    required
                    value={formData.preferredMoveInDate}
                    error={fieldErrors.preferredMoveInDate}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        preferredMoveInDate: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between border-t border-[#172B4D]/10 pt-5">
              {currentStep > 1 ? (
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep((prev) => prev - 1)}
                >
                  Previous
                </Button>
              ) : (
                <div />
              )}

              {currentStep < 3 ? (
                <Button variant="primary" onClick={handleNextStep}>
                  Next Step
                </Button>
              ) : (
                <Button type="submit" variant="teal" isLoading={isSaving}>
                  {isSaving ? 'Saving Profile...' : 'Save Profile'}
                </Button>
              )}
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

export default ProfilePage;
