import { useEffect, useState } from 'react';
import { Check, Flag, X } from 'lucide-react';
import api from '../services/api';
import Button from './Button';
import ErrorMessage from './ErrorMessage';

const USER_REPORT_CATEGORIES = [
  { value: 'suspicious_profile', label: 'Suspicious user profile' },
  { value: 'inappropriate_content', label: 'Inappropriate communication' },
  { value: 'harassment', label: 'Harassment or abusive behavior' },
  { value: 'scam_or_fraud', label: 'Spam or scam' },
  { value: 'spam', label: 'Unsolicited promotion / spam' },
  { value: 'other', label: 'Other safety concern' },
];

const PROPERTY_REPORT_CATEGORIES = [
  { value: 'misleading_listing', label: 'Misleading property listing' },
  { value: 'fake_listing', label: 'Fake property information' },
  { value: 'incorrect_details', label: 'Incorrect rent, deposit, or address' },
  { value: 'scam_or_fraud', label: 'Spam or scam' },
  { value: 'inappropriate_content', label: 'Inappropriate listing content' },
  { value: 'other', label: 'Other safety concern' },
];

function ReportModal({
  isOpen,
  targetType = 'user',
  targetId,
  targetLabel = 'this item',
  onClose,
}) {
  const categories =
    targetType === 'property'
      ? PROPERTY_REPORT_CATEGORIES
      : USER_REPORT_CATEGORIES;

  const [reason, setReason] = useState(categories[0].value);
  const [description, setDescription] = useState('');
  const [supportingEvidence, setSupportingEvidence] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedInfo, setSubmittedInfo] = useState(null);

  useEffect(() => {
    setReason(
      targetType === 'property'
        ? PROPERTY_REPORT_CATEGORIES[0].value
        : USER_REPORT_CATEGORIES[0].value
    );
  }, [targetType, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (description.trim().length < 10) {
      setError('Please describe the issue in at least 10 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post('/reports', {
        targetType,
        ...(targetType === 'user'
          ? { reportedUser: targetId }
          : { reportedProperty: targetId }),
        reason,
        description: description.trim(),
        supportingEvidence: supportingEvidence.trim(),
      });
      setSubmittedInfo({
        id: res.data.report?.id,
        message:
          res.data.message ||
          'Your report has been submitted privately for administrative review.',
      });
      setDescription('');
      setSupportingEvidence('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setSubmittedInfo(null);
    setError('');
    setDescription('');
    setSupportingEvidence('');
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#172B4D]/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="w-full max-w-md rounded-lg border border-[#172B4D]/15 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-[#172B4D]/10 pb-3">
          <div className="flex items-center gap-2 text-[#172B4D]">
            <Flag className="h-4 w-4 text-red-700" aria-hidden="true" />
            <h2 id="report-modal-title" className="text-base font-bold">
              Report {targetLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close report dialog"
            className="rounded p-1 text-[#172B4D]/60 hover:bg-[#F7F6F2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submittedInfo ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-2 rounded-md border border-[#3F8178]/30 bg-[#3F8178]/10 p-3.5 text-sm text-[#172B4D]">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#3F8178]" />
              <div>
                <p className="font-medium">{submittedInfo.message}</p>
                {submittedInfo.id && (
                  <p className="mt-1 text-xs text-[#172B4D]/70">
                    Reference ID: {submittedInfo.id} · Status: Pending
                  </p>
                )}
              </div>
            </div>
            <Button variant="primary" size="sm" fullWidth onClick={handleClose}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <ErrorMessage message={error} onDismiss={() => setError('')} />

            <div>
              <label
                htmlFor="report-reason"
                className="mb-1.5 block text-sm font-medium text-[#172B4D]"
              >
                Report Category <span className="text-[#3F8178]">*</span>
              </label>
              <select
                id="report-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
              >
                {categories.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="report-description"
                className="mb-1.5 block text-sm font-medium text-[#172B4D]"
              >
                Description <span className="text-[#3F8178]">*</span>
              </label>
              <textarea
                id="report-description"
                rows={4}
                maxLength={1500}
                placeholder="Describe the issue clearly (at least 10 characters)..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="report-evidence"
                className="mb-1.5 block text-sm font-medium text-[#172B4D]"
              >
                Supporting Evidence (Optional)
              </label>
              <textarea
                id="report-evidence"
                rows={2}
                maxLength={1000}
                placeholder="Add message dates, specific discrepancies, or screenshot links..."
                value={supportingEvidence}
                onChange={(e) => setSupportingEvidence(e.target.value)}
                className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
              />
            </div>

            <p className="text-[11px] text-[#172B4D]/60">
              Reports are private and reviewed by FlatMate administrators before
              any account action is taken.
            </p>

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="danger"
                size="sm"
                isLoading={isSubmitting}
              >
                Submit Report
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default ReportModal;
