import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Bookmark, ChevronLeft, ChevronRight, Sparkles, Users } from 'lucide-react';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import FilterSidebar from '../components/FilterSidebar';
import FlatmateCard from '../components/FlatmateCard';
import LoadingState from '../components/LoadingState';
import SearchBar from '../components/SearchBar';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const INITIAL_FILTERS = {
  location: 'All Bengaluru',
  minBudget: '',
  maxBudget: '',
  occupation: 'all',
  foodPreference: 'all',
  moveInBy: '',
  smokingPreference: 'all',
  sleepingSchedule: 'all',
  cleanlinessPreference: 'all',
};

function FlatmatesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();

  const initialQuery = searchParams.get('location') || 'Bengaluru';

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [searchQuery, setSearchQuery] = useState(
    initialQuery.toLowerCase() === 'bengaluru' ? '' : initialQuery
  );
  const [sortBy, setSortBy] = useState('compatibility');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState('all'); // 'all' | 'saved'

  const [flatmates, setFlatmates] = useState([]);
  const [viewerHasProfile, setViewerHasProfile] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 9,
    totalCount: 0,
    totalPages: 1,
  });
  const [savedIds, setSavedIds] = useState(new Set());
  const [connectionStatusByUser, setConnectionStatusByUser] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchUserMeta = useCallback(async () => {
    if (!isAuthenticated) {
      setSavedIds(new Set());
      setConnectionStatusByUser({});
      return;
    }

    try {
      const [savedRes, reqRes] = await Promise.all([
        api.get('/flatmates/saved'),
        api.get('/contact-requests'),
      ]);

      setSavedIds(new Set(savedRes.data.savedProfileIds || []));

      const statusMap = {};
      (reqRes.data.incomingPending || []).forEach((r) => {
        if (r.sender?._id) statusMap[r.sender._id] = 'pending';
      });
      (reqRes.data.outgoingPending || []).forEach((r) => {
        if (r.receiver?._id) statusMap[r.receiver._id] = 'pending';
      });
      (reqRes.data.acceptedConnections || []).forEach((c) => {
        if (c.user?.id) statusMap[c.user.id] = 'accepted';
      });
      setConnectionStatusByUser(statusMap);
    } catch {
      // Non-blocking sync
    }
  }, [isAuthenticated]);

  const fetchFlatmates = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      if (viewMode === 'saved') {
        if (!isAuthenticated) {
          navigate('/login', { state: { from: { pathname: '/flatmates' } } });
          return;
        }
        const res = await api.get('/flatmates/saved');
        setFlatmates(res.data.flatmates || []);
        setSavedIds(new Set(res.data.savedProfileIds || []));
        setPagination({
          page: 1,
          limit: 50,
          totalCount: res.data.flatmates?.length || 0,
          totalPages: 1,
        });
        return;
      }

      const params = {
        page,
        limit: 9,
        sort: sortBy,
      };
      if (searchQuery.trim()) params.q = searchQuery.trim();
      if (filters.location !== 'All Bengaluru') params.location = filters.location;
      if (filters.minBudget) params.minBudget = filters.minBudget;
      if (filters.maxBudget) params.maxBudget = filters.maxBudget;
      if (filters.occupation !== 'all') params.occupation = filters.occupation;
      if (filters.foodPreference !== 'all') {
        params.foodPreference = filters.foodPreference;
      }
      if (filters.moveInBy) params.moveInBy = filters.moveInBy;
      if (filters.smokingPreference !== 'all') {
        params.smokingPreference = filters.smokingPreference;
      }
      if (filters.sleepingSchedule !== 'all') {
        params.sleepingSchedule = filters.sleepingSchedule;
      }
      if (filters.cleanlinessPreference !== 'all') {
        params.cleanlinessPreference = filters.cleanlinessPreference;
      }

      const res = await api.get('/flatmates', { params });
      setFlatmates(res.data.flatmates || []);
      setViewerHasProfile(Boolean(res.data.viewerHasProfile));
      setPagination(
        res.data.pagination || {
          page: 1,
          limit: 9,
          totalCount: 0,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load flatmate profiles right now.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [filters, isAuthenticated, navigate, page, searchQuery, sortBy, viewMode]);

  useEffect(() => {
    fetchUserMeta();
  }, [fetchUserMeta]);

  useEffect(() => {
    fetchFlatmates();
  }, [fetchFlatmates]);

  const handleToggleSave = async (mate) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/flatmates' } } });
      return;
    }

    const id = mate.profileId;
    const saved = savedIds.has(id);

    try {
      if (saved) {
        await api.delete(`/flatmates/${id}/save`);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        if (viewMode === 'saved') {
          setFlatmates((prev) => prev.filter((item) => item.profileId !== id));
        }
      } else {
        await api.post(`/flatmates/${id}/save`);
        setSavedIds((prev) => new Set(prev).add(id));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update saved flatmates.');
    }
  };

  const handleConnect = async (mate) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/flatmates' } } });
      return;
    }

    const currentStatus = connectionStatusByUser[mate.userId];
    if (currentStatus === 'accepted') {
      navigate('/messages');
      return;
    }

    try {
      await api.post('/contact-requests', {
        receiverId: mate.userId,
        message: `Hi ${mate.firstName}, I'd like to connect on FlatMate!`,
      });
      setConnectionStatusByUser((prev) => ({
        ...prev,
        [mate.userId]: 'pending',
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send connection request.');
    }
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setSearchQuery('');
    setSortBy('compatibility');
    setPage(1);
    setViewMode('all');
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
          Bengaluru Flatmates
        </p>
        <h1 className="mt-1 text-3xl font-bold text-[#172B4D]">
          Find Compatible Flatmates
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#172B4D]/75">
          Discover people looking for flatmates in Bengaluru. Compatibility
          scores are computed directly from your saved preferences.
        </p>

        {isAuthenticated && !viewerHasProfile && !isLoading && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#3F8178]/30 bg-white px-4 py-3 text-sm">
            <div className="flex items-center gap-2 text-[#172B4D]">
              <Sparkles className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
              <span>
                Complete your flatmate profile to unlock personalized
                compatibility percentages.
              </span>
            </div>
            <Link
              to="/profile"
              className="font-semibold text-[#3F8178] hover:underline"
            >
              Set Up Profile →
            </Link>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="w-full max-w-2xl">
            <SearchBar
              initialLocation={initialQuery}
              initialCategory="flatmates"
              onSearch={({ location, category }) => {
                if (category === 'accommodation') {
                  navigate(`/accommodation?location=${encodeURIComponent(location)}`);
                  return;
                }
                setSearchQuery(
                  location.toLowerCase() === 'bengaluru' ? '' : location
                );
                setViewMode('all');
                setPage(1);
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isAuthenticated && (
              <Button
                variant={viewMode === 'saved' ? 'teal' : 'outline'}
                size="sm"
                onClick={() =>
                  setViewMode((prev) => (prev === 'saved' ? 'all' : 'saved'))
                }
              >
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                <span>
                  {viewMode === 'saved'
                    ? 'Showing Saved'
                    : `Saved (${savedIds.size})`}
                </span>
              </Button>
            )}

            {viewMode === 'all' && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="sort-flatmates"
                  className="text-xs font-medium text-[#172B4D]/70"
                >
                  Sort by:
                </label>
                <select
                  id="sort-flatmates"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-xs font-medium text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
                >
                  <option value="compatibility">Best Compatibility</option>
                  <option value="newest">Newest Profiles</option>
                  <option value="budget_asc">Budget: Low to High</option>
                </select>
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6">
          <ErrorMessage message={error} onDismiss={() => setError('')} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <FilterSidebar
            mode="flatmates"
            filters={filters}
            onChange={(next) => {
              setFilters(next);
              setPage(1);
              setViewMode('all');
            }}
            onReset={handleReset}
          />
        </div>

        <div className="lg:col-span-3">
          {isLoading ? (
            <LoadingState message="Finding flatmates in Bengaluru..." />
          ) : flatmates.length === 0 ? (
            <EmptyState
              icon={Users}
              title={
                viewMode === 'saved'
                  ? 'No saved flatmates yet'
                  : 'No matching flatmates found'
              }
              description={
                viewMode === 'saved'
                  ? 'Save flatmate profiles you want to revisit.'
                  : 'Try broadening your budget, area, or lifestyle filters to see more people.'
              }
              actionLabel={
                viewMode === 'saved' ? 'Browse All Flatmates' : 'Reset Filters'
              }
              onAction={handleReset}
            />
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between text-xs text-[#172B4D]/70">
                <span>
                  Showing <strong className="text-[#172B4D]">{flatmates.length}</strong>{' '}
                  of <strong className="text-[#172B4D]">{pagination.totalCount}</strong>{' '}
                  active flatmate profiles
                </span>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                {flatmates.map((mate) => (
                  <FlatmateCard
                    key={mate.profileId}
                    flatmate={mate}
                    isSaved={savedIds.has(mate.profileId)}
                    connectionStatus={connectionStatusByUser[mate.userId] || null}
                    onToggleSave={handleToggleSave}
                    onConnect={handleConnect}
                    onAction={(item) => navigate(`/flatmates/${item.profileId}`)}
                  />
                ))}
              </div>

              {viewMode === 'all' && pagination.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-between border-t border-[#172B4D]/10 pt-5">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Previous</span>
                  </Button>

                  <span className="text-xs font-medium text-[#172B4D]/75">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= pagination.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(pagination.totalPages, p + 1))
                    }
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default FlatmatesPage;
