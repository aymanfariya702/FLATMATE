import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Eye,
  Flag,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingState from '../components/LoadingState';
import api from '../services/api';

const REPORT_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
];

const REPORT_STATUS_STYLES = {
  pending: 'bg-amber-100 text-amber-900 border-amber-300',
  under_review: 'bg-blue-100 text-blue-900 border-blue-300',
  resolved: 'bg-[#3F8178]/15 text-[#2d615a] border-[#3F8178]/35',
  rejected: 'bg-gray-100 text-gray-700 border-gray-300',
};

const ACCOUNT_STATUS_STYLES = {
  active: 'bg-[#3F8178]/15 text-[#2d615a] border-[#3F8178]/35',
  suspended: 'bg-red-100 text-red-800 border-red-300',
  deactivated: 'bg-gray-100 text-gray-700 border-gray-300',
};

const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const formatReason = (reason = '') =>
  reason
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('reports');
  const [overview, setOverview] = useState({
    totalUsers: 0,
    totalProperties: 0,
    activeListings: 0,
    pendingReports: 0,
    suspendedAccounts: 0,
  });
  const [recentLogs, setRecentLogs] = useState([]);
  const [isLoadingOverview, setIsLoadingOverview] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Reports state
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportFilters, setReportFilters] = useState({
    status: 'all',
    targetType: 'all',
    q: '',
    page: 1,
  });
  const [reportPagination, setReportPagination] = useState({
    page: 1,
    totalPages: 1,
    totalCount: 0,
  });
  const [editingReportId, setEditingReportId] = useState(null);
  const [reportDraft, setReportDraft] = useState({
    status: 'pending',
    internalNotes: '',
    adminResponse: '',
  });
  const [savingReportId, setSavingReportId] = useState(null);

  // Users state
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userFilters, setUserFilters] = useState({
    q: '',
    role: 'all',
    accountStatus: 'all',
    reportedOnly: false,
    page: 1,
  });
  const [userPagination, setUserPagination] = useState({
    page: 1,
    totalPages: 1,
    totalCount: 0,
  });
  const [inspectedUser, setInspectedUser] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [userConfirmTarget, setUserConfirmTarget] = useState(null);
  const [userActionReason, setUserActionReason] = useState('');
  const [isUpdatingUser, setIsUpdatingUser] = useState(false);

  // Properties state
  const [properties, setProperties] = useState([]);
  const [propertiesLoading, setPropertiesLoading] = useState(false);
  const [propertyFilters, setPropertyFilters] = useState({
    q: '',
    availabilityStatus: 'all',
    propertyType: 'all',
    reportedOnly: false,
    page: 1,
  });
  const [propertyPagination, setPropertyPagination] = useState({
    page: 1,
    totalPages: 1,
    totalCount: 0,
  });
  const [updatingPropertyId, setUpdatingPropertyId] = useState(null);
  const [propertyDeleteTarget, setPropertyDeleteTarget] = useState(null);
  const [isDeletingProperty, setIsDeletingProperty] = useState(false);

  const loadOverview = useCallback(async () => {
    setIsLoadingOverview(true);
    try {
      const res = await api.get('/admin/overview');
      setOverview(res.data.overview || {});
      setRecentLogs(res.data.recentLogs || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin overview.');
    } finally {
      setIsLoadingOverview(false);
    }
  }, []);

  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    try {
      const res = await api.get('/admin/reports', {
        params: {
          status: reportFilters.status,
          targetType: reportFilters.targetType,
          q: reportFilters.q,
          page: reportFilters.page,
          limit: 10,
        },
      });
      setReports(res.data.reports || []);
      setReportPagination(
        res.data.pagination || { page: 1, totalPages: 1, totalCount: 0 }
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reports.');
    } finally {
      setReportsLoading(false);
    }
  }, [reportFilters]);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const res = await api.get('/admin/users', {
        params: {
          q: userFilters.q,
          role: userFilters.role,
          accountStatus: userFilters.accountStatus,
          reportedOnly: userFilters.reportedOnly ? 'true' : 'false',
          page: userFilters.page,
          limit: 10,
        },
      });
      setUsers(res.data.users || []);
      setUserPagination(
        res.data.pagination || { page: 1, totalPages: 1, totalCount: 0 }
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setUsersLoading(false);
    }
  }, [userFilters]);

  const loadProperties = useCallback(async () => {
    setPropertiesLoading(true);
    try {
      const res = await api.get('/admin/properties', {
        params: {
          q: propertyFilters.q,
          availabilityStatus: propertyFilters.availabilityStatus,
          propertyType: propertyFilters.propertyType,
          reportedOnly: propertyFilters.reportedOnly ? 'true' : 'false',
          page: propertyFilters.page,
          limit: 10,
        },
      });
      setProperties(res.data.properties || []);
      setPropertyPagination(
        res.data.pagination || { page: 1, totalPages: 1, totalCount: 0 }
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load properties.');
    } finally {
      setPropertiesLoading(false);
    }
  }, [propertyFilters]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (activeTab === 'reports') {
      loadReports();
    } else if (activeTab === 'users') {
      loadUsers();
    } else if (activeTab === 'properties') {
      loadProperties();
    }
  }, [activeTab, loadReports, loadUsers, loadProperties]);

  const handleRefreshAll = () => {
    setError('');
    loadOverview();
    if (activeTab === 'reports') loadReports();
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'properties') loadProperties();
  };

  const openReportEditor = (report) => {
    setEditingReportId(report._id);
    setReportDraft({
      status: report.status,
      internalNotes: report.internalNotes || '',
      adminResponse: report.adminResponse || '',
    });
  };

  const handleSaveReport = async (reportId) => {
    setSavingReportId(reportId);
    setError('');
    setSuccessMessage('');
    try {
      const res = await api.patch(`/admin/reports/${reportId}`, reportDraft);
      setReports((prev) =>
        prev.map((item) => (item._id === reportId ? res.data.report : item))
      );
      setEditingReportId(null);
      setSuccessMessage('Report updated and audit log recorded.');
      loadOverview();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update report.');
    } finally {
      setSavingReportId(null);
    }
  };

  const handleInspectUser = async (userId) => {
    setInspectLoading(true);
    setError('');
    try {
      const res = await api.get(`/admin/users/${userId}`);
      setInspectedUser(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load user details.');
    } finally {
      setInspectLoading(false);
    }
  };

  const handleConfirmUserStatus = async () => {
    if (!userConfirmTarget) return;
    const nextStatus =
      userConfirmTarget.accountStatus === 'suspended' ? 'active' : 'suspended';

    setIsUpdatingUser(true);
    setError('');
    setSuccessMessage('');
    try {
      const res = await api.patch(
        `/admin/users/${userConfirmTarget._id}/status`,
        {
          accountStatus: nextStatus,
          reason: userActionReason.trim(),
        }
      );
      setUsers((prev) =>
        prev.map((u) =>
          u._id === userConfirmTarget._id
            ? { ...u, accountStatus: res.data.user.accountStatus }
            : u
        )
      );
      if (inspectedUser?.user?._id === userConfirmTarget._id) {
        setInspectedUser((prev) => ({
          ...prev,
          user: { ...prev.user, accountStatus: res.data.user.accountStatus },
        }));
      }
      setSuccessMessage(res.data.message || 'User account status updated.');
      setUserConfirmTarget(null);
      setUserActionReason('');
      loadOverview();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to update user account status.'
      );
    } finally {
      setIsUpdatingUser(false);
    }
  };

  const handleChangePropertyStatus = async (propertyId, availabilityStatus) => {
    setUpdatingPropertyId(propertyId);
    setError('');
    setSuccessMessage('');
    try {
      const res = await api.patch(`/admin/properties/${propertyId}/status`, {
        availabilityStatus,
      });
      setProperties((prev) =>
        prev.map((prop) =>
          prop._id === propertyId
            ? { ...prop, availabilityStatus: res.data.property.availabilityStatus }
            : prop
        )
      );
      setSuccessMessage('Property status updated.');
      loadOverview();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to update property status.'
      );
    } finally {
      setUpdatingPropertyId(null);
    }
  };

  const handleConfirmRemoveProperty = async () => {
    if (!propertyDeleteTarget) return;
    setIsDeletingProperty(true);
    setError('');
    setSuccessMessage('');
    try {
      const res = await api.delete(
        `/admin/properties/${propertyDeleteTarget._id}`
      );
      setProperties((prev) =>
        prev.filter((prop) => prop._id !== propertyDeleteTarget._id)
      );
      setSuccessMessage(res.data.message || 'Property listing removed.');
      setPropertyDeleteTarget(null);
      loadOverview();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to remove property listing.'
      );
    } finally {
      setIsDeletingProperty(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
            FlatMate Administration
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[#172B4D]">
            Admin Safety &amp; Operations Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#172B4D]/75">
            Review private safety reports, moderate property listings, and manage
            account statuses with full audit logging.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={handleRefreshAll}>
          <span className="inline-flex items-center gap-1.5">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Refresh Data</span>
          </span>
        </Button>
      </div>

      {error && (
        <div className="mb-4">
          <ErrorMessage message={error} onDismiss={() => setError('')} />
        </div>
      )}

      {successMessage && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-[#3F8178]/35 bg-[#3F8178]/10 px-4 py-3 text-sm text-[#172B4D]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            aria-label="Dismiss notification"
            className="text-[#172B4D]/60 hover:text-[#172B4D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Overview Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-lg border border-[#172B4D]/12 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#172B4D]/60">
            <span>Total Users</span>
            <Users className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172B4D]">
            {isLoadingOverview ? '—' : overview.totalUsers}
          </p>
        </div>

        <div className="rounded-lg border border-[#172B4D]/12 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#172B4D]/60">
            <span>Property Listings</span>
            <Building2 className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172B4D]">
            {isLoadingOverview ? '—' : overview.totalProperties}
          </p>
        </div>

        <div className="rounded-lg border border-[#172B4D]/12 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#172B4D]/60">
            <span>Active Listings</span>
            <ShieldCheck className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172B4D]">
            {isLoadingOverview ? '—' : overview.activeListings}
          </p>
        </div>

        <div className="rounded-lg border border-[#172B4D]/12 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#172B4D]/60">
            <span>Pending Reports</span>
            <Flag className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172B4D]">
            {isLoadingOverview ? '—' : overview.pendingReports}
          </p>
        </div>

        <div className="rounded-lg border border-[#172B4D]/12 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#172B4D]/60">
            <span>Suspended Accounts</span>
            <ShieldAlert className="h-4 w-4 text-red-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172B4D]">
            {isLoadingOverview ? '—' : overview.suspendedAccounts}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#172B4D]/12 pb-3">
        {[
          { id: 'reports', label: 'Reports', icon: Flag },
          { id: 'users', label: 'User Management', icon: Users },
          { id: 'properties', label: 'Property Listings', icon: Building2 },
          { id: 'logs', label: 'Audit Logs', icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={[
                'inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[#172B4D] text-[#F7F6F2]'
                  : 'border border-[#172B4D]/15 bg-white text-[#172B4D]/80 hover:border-[#172B4D]/35 hover:text-[#172B4D]',
              ].join(' ')}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: REPORTS */}
      {activeTab === 'reports' && (
        <div className="mt-6 space-y-5">
          <div className="grid gap-3 rounded-lg border border-[#172B4D]/12 bg-white p-4 sm:grid-cols-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#172B4D]/45"
                aria-hidden="true"
              />
              <input
                type="text"
                placeholder="Search report description or notes..."
                value={reportFilters.q}
                onChange={(e) =>
                  setReportFilters((prev) => ({
                    ...prev,
                    q: e.target.value,
                    page: 1,
                  }))
                }
                className="w-full rounded-md border border-[#172B4D]/20 bg-white py-2 pl-9 pr-3 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter reports by status"
              value={reportFilters.status}
              onChange={(e) =>
                setReportFilters((prev) => ({
                  ...prev,
                  status: e.target.value,
                  page: 1,
                }))
              }
              className="rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              {REPORT_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter reports by target type"
              value={reportFilters.targetType}
              onChange={(e) =>
                setReportFilters((prev) => ({
                  ...prev,
                  targetType: e.target.value,
                  page: 1,
                }))
              }
              className="rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
            >
              <option value="all">All Targets</option>
              <option value="user">Reported Users</option>
              <option value="property">Reported Properties</option>
            </select>
          </div>

          {reportsLoading ? (
            <LoadingState message="Loading safety reports..." />
          ) : reports.length === 0 ? (
            <EmptyState
              title="No reports match your filters"
              description="Submitted reports from users and listings will appear here for administrative review."
            />
          ) : (
            <div className="space-y-4">
              {reports.map((report) => {
                const isEditing = editingReportId === report._id;
                return (
                  <article
                    key={report._id}
                    className="rounded-lg border border-[#172B4D]/12 bg-white p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded border px-2 py-0.5 text-xs font-semibold uppercase ${
                              REPORT_STATUS_STYLES[report.status] ||
                              'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {report.status.replace('_', ' ')}
                          </span>
                          <span className="rounded bg-[#F7F6F2] px-2 py-0.5 text-xs font-medium text-[#172B4D]">
                            {report.targetType === 'user'
                              ? 'User Report'
                              : 'Property Report'}
                          </span>
                          <span className="text-sm font-semibold text-[#172B4D]">
                            {formatReason(report.reason)}
                          </span>
                        </div>

                        <p className="text-xs text-[#172B4D]/65">
                          Submitted by{' '}
                          <strong className="text-[#172B4D]">
                            {report.reporter?.fullName || 'Unknown User'}
                          </strong>{' '}
                          ({report.reporter?.email || '—'}) on{' '}
                          {formatDate(report.createdAt)}
                        </p>
                      </div>

                      {!isEditing && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openReportEditor(report)}
                        >
                          Review / Update
                        </Button>
                      )}
                    </div>

                    <div className="mt-4 grid gap-4 rounded-md bg-[#F7F6F2]/70 p-3.5 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#172B4D]/55">
                          Target
                        </p>
                        {report.targetType === 'user' ? (
                          <div className="mt-1">
                            <p className="font-medium text-[#172B4D]">
                              {report.reportedUser?.fullName || 'Deleted User'}
                            </p>
                            <p className="text-xs text-[#172B4D]/70">
                              {report.reportedUser?.email || '—'} · Status:{' '}
                              <span className="capitalize">
                                {report.reportedUser?.accountStatus || '—'}
                              </span>
                            </p>
                          </div>
                        ) : (
                          <div className="mt-1">
                            <p className="font-medium text-[#172B4D]">
                              {report.reportedProperty?.title ||
                                'Removed Property'}
                            </p>
                            <p className="text-xs text-[#172B4D]/70">
                              {report.reportedProperty?.location || '—'} ·{' '}
                              <span className="capitalize">
                                {report.reportedProperty?.isDeleted
                                  ? 'Removed'
                                  : report.reportedProperty?.availabilityStatus ||
                                    '—'}
                              </span>
                            </p>
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#172B4D]/55">
                          Description
                        </p>
                        <p className="mt-1 text-[#172B4D]/85">
                          {report.description}
                        </p>
                        {report.supportingEvidence && (
                          <p className="mt-1.5 text-xs text-[#172B4D]/70">
                            <strong>Evidence:</strong>{' '}
                            {report.supportingEvidence}
                          </p>
                        )}
                      </div>
                    </div>

                    {(report.internalNotes || report.reviewedBy) && !isEditing && (
                      <div className="mt-3 border-t border-[#172B4D]/10 pt-3 text-xs text-[#172B4D]/75">
                        {report.internalNotes && (
                          <p>
                            <strong>Internal Notes:</strong>{' '}
                            {report.internalNotes}
                          </p>
                        )}
                        {report.reviewedBy && (
                          <p className="mt-1 text-[#172B4D]/60">
                            Last reviewed by {report.reviewedBy.fullName} on{' '}
                            {formatDate(report.reviewedAt)}
                          </p>
                        )}
                      </div>
                    )}

                    {isEditing && (
                      <div className="mt-4 space-y-3 border-t border-[#172B4D]/12 pt-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-[#172B4D]">
                              Update Status
                            </label>
                            <select
                              value={reportDraft.status}
                              onChange={(e) =>
                                setReportDraft((prev) => ({
                                  ...prev,
                                  status: e.target.value,
                                }))
                              }
                              className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
                            >
                              {REPORT_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-[#172B4D]">
                              Admin Response (Optional)
                            </label>
                            <input
                              type="text"
                              maxLength={1000}
                              placeholder="Summary of resolution or action..."
                              value={reportDraft.adminResponse}
                              onChange={(e) =>
                                setReportDraft((prev) => ({
                                  ...prev,
                                  adminResponse: e.target.value,
                                }))
                              }
                              className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#172B4D]">
                            Internal Admin Notes
                          </label>
                          <textarea
                            rows={2}
                            maxLength={2000}
                            placeholder="Record private investigation notes..."
                            value={reportDraft.internalNotes}
                            onChange={(e) =>
                              setReportDraft((prev) => ({
                                ...prev,
                                internalNotes: e.target.value,
                              }))
                            }
                            className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
                          />
                        </div>

                        <div className="flex flex-wrap justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingReportId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="teal"
                            size="sm"
                            isLoading={savingReportId === report._id}
                            onClick={() => handleSaveReport(report._id)}
                          >
                            Save Review
                          </Button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}

              {reportPagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-sm">
                  <span className="text-[#172B4D]/70">
                    Page {reportPagination.page} of {reportPagination.totalPages}{' '}
                    ({reportPagination.totalCount} total)
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={reportFilters.page <= 1}
                      onClick={() =>
                        setReportFilters((prev) => ({
                          ...prev,
                          page: prev.page - 1,
                        }))
                      }
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={
                        reportFilters.page >= reportPagination.totalPages
                      }
                      onClick={() =>
                        setReportFilters((prev) => ({
                          ...prev,
                          page: prev.page + 1,
                        }))
                      }
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: USERS */}
      {activeTab === 'users' && (
        <div className="mt-6 space-y-5">
          <div className="grid gap-3 rounded-lg border border-[#172B4D]/12 bg-white p-4 sm:grid-cols-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#172B4D]/45"
                aria-hidden="true"
              />
              <input
                type="text"
                placeholder="Search name or email..."
                value={userFilters.q}
                onChange={(e) =>
                  setUserFilters((prev) => ({
                    ...prev,
                    q: e.target.value,
                    page: 1,
                  }))
                }
                className="w-full rounded-md border border-[#172B4D]/20 bg-white py-2 pl-9 pr-3 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter users by role"
              value={userFilters.role}
              onChange={(e) =>
                setUserFilters((prev) => ({
                  ...prev,
                  role: e.target.value,
                  page: 1,
                }))
              }
              className="rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
            >
              <option value="all">All Roles</option>
              <option value="seeker">Seekers</option>
              <option value="owner">Property Owners</option>
              <option value="admin">Admins</option>
            </select>

            <select
              aria-label="Filter users by account status"
              value={userFilters.accountStatus}
              onChange={(e) =>
                setUserFilters((prev) => ({
                  ...prev,
                  accountStatus: e.target.value,
                  page: 1,
                }))
              }
              className="rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="deactivated">Deactivated</option>
            </select>

            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-[#172B4D]/15 px-3 py-2 text-sm text-[#172B4D]">
              <input
                type="checkbox"
                checked={userFilters.reportedOnly}
                onChange={(e) =>
                  setUserFilters((prev) => ({
                    ...prev,
                    reportedOnly: e.target.checked,
                    page: 1,
                  }))
                }
                className="h-4 w-4 accent-[#3F8178]"
              />
              <span>Reported only</span>
            </label>
          </div>

          {usersLoading ? (
            <LoadingState message="Loading registered users..." />
          ) : users.length === 0 ? (
            <EmptyState
              title="No users match your filters"
              description="Try clearing the search query or role filter."
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#172B4D]/12 bg-white">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#172B4D]/10 text-left text-sm">
                  <thead className="bg-[#F7F6F2] text-xs font-semibold uppercase tracking-wider text-[#172B4D]/70">
                    <tr>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Reports</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#172B4D]/10">
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-[#F7F6F2]/40">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#172B4D]">
                            {u.fullName}
                          </p>
                          <p className="text-xs text-[#172B4D]/65">{u.email}</p>
                        </td>
                        <td className="px-4 py-3 capitalize text-[#172B4D]">
                          {u.role}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded border px-2 py-0.5 text-xs font-semibold capitalize ${
                              ACCOUNT_STATUS_STYLES[u.accountStatus] ||
                              'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {u.accountStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {u.reportCount > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                              <AlertTriangle className="h-3 w-3" />
                              {u.reportCount}
                            </span>
                          ) : (
                            <span className="text-xs text-[#172B4D]/50">0</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleInspectUser(u._id)}
                            >
                              <span className="inline-flex items-center gap-1">
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Inspect</span>
                              </span>
                            </Button>

                            {u.role !== 'admin' && (
                              <Button
                                variant={
                                  u.accountStatus === 'suspended'
                                    ? 'teal'
                                    : 'danger'
                                }
                                size="sm"
                                onClick={() => setUserConfirmTarget(u)}
                              >
                                <span className="inline-flex items-center gap-1">
                                  {u.accountStatus === 'suspended' ? (
                                    <>
                                      <UserCheck
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>Reactivate</span>
                                    </>
                                  ) : (
                                    <>
                                      <UserX
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>Suspend</span>
                                    </>
                                  )}
                                </span>
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {userPagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-sm">
              <span className="text-[#172B4D]/70">
                Page {userPagination.page} of {userPagination.totalPages} (
                {userPagination.totalCount} total)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={userFilters.page <= 1}
                  onClick={() =>
                    setUserFilters((prev) => ({
                      ...prev,
                      page: prev.page - 1,
                    }))
                  }
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={userFilters.page >= userPagination.totalPages}
                  onClick={() =>
                    setUserFilters((prev) => ({
                      ...prev,
                      page: prev.page + 1,
                    }))
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PROPERTIES */}
      {activeTab === 'properties' && (
        <div className="mt-6 space-y-5">
          <div className="grid gap-3 rounded-lg border border-[#172B4D]/12 bg-white p-4 sm:grid-cols-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#172B4D]/45"
                aria-hidden="true"
              />
              <input
                type="text"
                placeholder="Search title or locality..."
                value={propertyFilters.q}
                onChange={(e) =>
                  setPropertyFilters((prev) => ({
                    ...prev,
                    q: e.target.value,
                    page: 1,
                  }))
                }
                className="w-full rounded-md border border-[#172B4D]/20 bg-white py-2 pl-9 pr-3 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter properties by availability"
              value={propertyFilters.availabilityStatus}
              onChange={(e) =>
                setPropertyFilters((prev) => ({
                  ...prev,
                  availabilityStatus: e.target.value,
                  page: 1,
                }))
              }
              className="rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="inactive">Inactive</option>
            </select>

            <select
              aria-label="Filter properties by type"
              value={propertyFilters.propertyType}
              onChange={(e) =>
                setPropertyFilters((prev) => ({
                  ...prev,
                  propertyType: e.target.value,
                  page: 1,
                }))
              }
              className="rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
            >
              <option value="all">All Types</option>
              <option value="room">Room</option>
              <option value="flat">Flat</option>
              <option value="pg">PG</option>
            </select>

            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-[#172B4D]/15 px-3 py-2 text-sm text-[#172B4D]">
              <input
                type="checkbox"
                checked={propertyFilters.reportedOnly}
                onChange={(e) =>
                  setPropertyFilters((prev) => ({
                    ...prev,
                    reportedOnly: e.target.checked,
                    page: 1,
                  }))
                }
                className="h-4 w-4 accent-[#3F8178]"
              />
              <span>Reported only</span>
            </label>
          </div>

          {propertiesLoading ? (
            <LoadingState message="Loading property listings..." />
          ) : properties.length === 0 ? (
            <EmptyState
              title="No property listings match your filters"
              description="Try clearing the search query or availability filter."
            />
          ) : (
            <div className="space-y-3">
              {properties.map((prop) => (
                <article
                  key={prop._id}
                  className="flex flex-col justify-between gap-4 rounded-lg border border-[#172B4D]/12 bg-white p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/accommodation/${prop._id}`}
                        className="text-base font-semibold text-[#172B4D] hover:text-[#3F8178] hover:underline"
                      >
                        {prop.title}
                      </Link>
                      <span className="rounded bg-[#F7F6F2] px-2 py-0.5 text-xs font-medium uppercase text-[#172B4D]">
                        {prop.propertyType}
                      </span>
                      {prop.reportCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                          <AlertTriangle className="h-3 w-3" />
                          {prop.reportCount} report
                          {prop.reportCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#172B4D]/70">
                      {prop.location} · ₹
                      {Number(prop.monthlyRent || 0).toLocaleString('en-IN')}
                      /month · Owner: {prop.owner?.fullName || 'Unknown'} (
                      {prop.owner?.email || '—'})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Change availability for ${prop.title}`}
                      value={prop.availabilityStatus}
                      disabled={updatingPropertyId === prop._id}
                      onChange={(e) =>
                        handleChangePropertyStatus(prop._id, e.target.value)
                      }
                      className="rounded-md border border-[#172B4D]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
                    >
                      <option value="available">Available</option>
                      <option value="occupied">Occupied</option>
                      <option value="inactive">Inactive</option>
                    </select>

                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setPropertyDeleteTarget(prop)}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </span>
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {propertyPagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-sm">
              <span className="text-[#172B4D]/70">
                Page {propertyPagination.page} of{' '}
                {propertyPagination.totalPages} ({propertyPagination.totalCount}{' '}
                total)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={propertyFilters.page <= 1}
                  onClick={() =>
                    setPropertyFilters((prev) => ({
                      ...prev,
                      page: prev.page - 1,
                    }))
                  }
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={
                    propertyFilters.page >= propertyPagination.totalPages
                  }
                  onClick={() =>
                    setPropertyFilters((prev) => ({
                      ...prev,
                      page: prev.page + 1,
                    }))
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {activeTab === 'logs' && (
        <div className="mt-6">
          {recentLogs.length === 0 ? (
            <EmptyState
              title="No administrative actions logged yet"
              description="Actions such as report updates, account suspensions, and listing removals are recorded automatically."
            />
          ) : (
            <div className="divide-y divide-[#172B4D]/10 rounded-lg border border-[#172B4D]/12 bg-white">
              {recentLogs.map((log) => (
                <div
                  key={log._id}
                  className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#172B4D] px-2 py-0.5 text-xs font-semibold text-[#F7F6F2]">
                        {log.action}
                      </span>
                      <span className="text-xs uppercase text-[#172B4D]/60">
                        {log.targetType}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[#172B4D]">{log.details}</p>
                  </div>
                  <div className="text-xs text-[#172B4D]/65 sm:text-right">
                    <p>{log.admin?.fullName || 'Admin'}</p>
                    <p>{formatDate(log.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Inspect User Modal */}
      {(inspectedUser || inspectLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#172B4D]/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-user-title"
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-lg border border-[#172B4D]/15 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between border-b border-[#172B4D]/10 pb-3">
              <h2
                id="inspect-user-title"
                className="text-base font-bold text-[#172B4D]"
              >
                User Account Details
              </h2>
              <button
                type="button"
                onClick={() => setInspectedUser(null)}
                aria-label="Close user details"
                className="rounded p-1 text-[#172B4D]/60 hover:bg-[#F7F6F2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {inspectLoading ? (
              <LoadingState message="Loading account details..." />
            ) : (
              inspectedUser && (
                <div className="mt-4 space-y-4 text-sm">
                  <div className="rounded-md bg-[#F7F6F2] p-4">
                    <p className="font-semibold text-[#172B4D]">
                      {inspectedUser.user.fullName}
                    </p>
                    <p className="text-xs text-[#172B4D]/70">
                      {inspectedUser.user.email} · Role:{' '}
                      <span className="capitalize">
                        {inspectedUser.user.role}
                      </span>{' '}
                      · Status:{' '}
                      <span className="capitalize">
                        {inspectedUser.user.accountStatus}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-[#172B4D]/65">
                      Joined: {formatDate(inspectedUser.user.createdAt)}
                    </p>
                  </div>

                  {inspectedUser.flatmateProfile && (
                    <div className="rounded-md border border-[#172B4D]/12 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
                        Flatmate Profile
                      </p>
                      <p className="mt-1 text-xs text-[#172B4D]/80">
                        Areas:{' '}
                        {(
                          inspectedUser.flatmateProfile.preferredLocations || []
                        ).join(', ') || '—'}
                      </p>
                      <p className="mt-1 text-xs text-[#172B4D]/80">
                        Budget: ₹
                        {inspectedUser.flatmateProfile.minBudget || 0} – ₹
                        {inspectedUser.flatmateProfile.maxBudget || 0}
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#172B4D]/60">
                      Reports Against User (
                      {inspectedUser.reportsAgainst?.length || 0})
                    </p>
                    {inspectedUser.reportsAgainst?.length ? (
                      <ul className="mt-2 space-y-2">
                        {inspectedUser.reportsAgainst.map((r) => (
                          <li
                            key={r._id}
                            className="rounded border border-[#172B4D]/12 p-3 text-xs"
                          >
                            <div className="flex justify-between font-semibold text-[#172B4D]">
                              <span>{formatReason(r.reason)}</span>
                              <span className="uppercase">{r.status}</span>
                            </div>
                            <p className="mt-1 text-[#172B4D]/75">
                              {r.description}
                            </p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-xs text-[#172B4D]/60">
                        No reports filed against this user.
                      </p>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Suspend / Reactivate User Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(userConfirmTarget)}
        title={
          userConfirmTarget?.accountStatus === 'suspended'
            ? `Reactivate ${userConfirmTarget?.fullName}?`
            : `Suspend ${userConfirmTarget?.fullName}?`
        }
        message={
          userConfirmTarget?.accountStatus === 'suspended'
            ? 'This user will regain access to their FlatMate account.'
            : 'This user will be blocked from signing in or using FlatMate APIs until reactivated.'
        }
        confirmLabel={
          userConfirmTarget?.accountStatus === 'suspended'
            ? 'Reactivate Account'
            : 'Suspend Account'
        }
        confirmVariant={
          userConfirmTarget?.accountStatus === 'suspended' ? 'teal' : 'danger'
        }
        isLoading={isUpdatingUser}
        onConfirm={handleConfirmUserStatus}
        onCancel={() => {
          setUserConfirmTarget(null);
          setUserActionReason('');
        }}
      />

      {/* Remove Property Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(propertyDeleteTarget)}
        title={`Remove "${propertyDeleteTarget?.title}"?`}
        message="This will remove the listing from public search and mark it inactive. This action is recorded in the admin audit log."
        confirmLabel="Remove Listing"
        confirmVariant="danger"
        isLoading={isDeletingProperty}
        onConfirm={handleConfirmRemoveProperty}
        onCancel={() => setPropertyDeleteTarget(null)}
      />
    </section>
  );
}

export default AdminDashboardPage;
