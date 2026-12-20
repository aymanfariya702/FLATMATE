import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bookmark, Building2, ChevronLeft, ChevronRight } from 'lucide-react';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import FilterSidebar from '../components/FilterSidebar';
import LoadingState from '../components/LoadingState';
import PropertyCard from '../components/PropertyCard';
import SearchBar from '../components/SearchBar';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const INITIAL_FILTERS = {
  location: 'All Bengaluru',
  minRent: '',
  maxRent: '',
  propertyType: 'all',
  furnishingStatus: 'all',
  bedrooms: 'all',
  amenities: [],
};

function AccommodationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();

  const initialQuery = searchParams.get('location') || 'Bengaluru';

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [searchQuery, setSearchQuery] = useState(
    initialQuery.toLowerCase() === 'bengaluru' ? '' : initialQuery
  );
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState('all'); // 'all' | 'saved'

  const [properties, setProperties] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 9,
    totalCount: 0,
    totalPages: 1,
  });
  const [savedIds, setSavedIds] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSavedIds = useCallback(async () => {
    if (!isAuthenticated) {
      setSavedIds(new Set());
      return;
    }
    try {
      const res = await api.get('/properties/saved');
      setSavedIds(new Set(res.data.savedIds || []));
    } catch {
      // Non-blocking: wishlist badge sync fails quietly if offline
    }
  }, [isAuthenticated]);

  const fetchListings = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      if (viewMode === 'saved') {
        if (!isAuthenticated) {
          navigate('/login', { state: { from: { pathname: '/accommodation' } } });
          return;
        }
        const res = await api.get('/properties/saved');
        setProperties(res.data.properties || []);
        setSavedIds(new Set(res.data.savedIds || []));
        setPagination({
          page: 1,
          limit: 50,
          totalCount: res.data.properties?.length || 0,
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
      if (filters.minRent) params.minRent = filters.minRent;
      if (filters.maxRent) params.maxRent = filters.maxRent;
      if (filters.propertyType !== 'all') params.propertyType = filters.propertyType;
      if (filters.furnishingStatus !== 'all') {
        params.furnishingStatus = filters.furnishingStatus;
      }
      if (filters.bedrooms !== 'all') params.bedrooms = filters.bedrooms;
      if (filters.amenities.length > 0) {
        params.amenities = filters.amenities.join(',');
      }

      const res = await api.get('/properties', { params });
      setProperties(res.data.properties || []);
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
          'Unable to load accommodation listings right now.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [filters, isAuthenticated, navigate, page, searchQuery, sortBy, viewMode]);

  useEffect(() => {
    fetchSavedIds();
  }, [fetchSavedIds]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const handleFilterChange = (nextFilters) => {
    setFilters(nextFilters);
    setPage(1);
    setViewMode('all');
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setSearchQuery('');
    setSortBy('newest');
    setPage(1);
    setViewMode('all');
  };

  const handleToggleSave = async (property) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/accommodation' } } });
      return;
    }

    const propId = property._id;
    const currentlySaved = savedIds.has(propId);

    try {
      if (currentlySaved) {
        await api.delete(`/properties/${propId}/save`);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(propId);
          return next;
        });
        if (viewMode === 'saved') {
          setProperties((prev) => prev.filter((item) => item._id !== propId));
        }
      } else {
        await api.post(`/properties/${propId}/save`);
        setSavedIds((prev) => new Set(prev).add(propId));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update wishlist.');
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
          Bengaluru Accommodation
        </p>
        <h1 className="mt-1 text-3xl font-bold text-[#172B4D]">
          Find Rooms, Flats &amp; PGs
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#172B4D]/75">
          Explore available accommodation listings across Bengaluru. Only
          active, available listings are displayed.
        </p>

        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="w-full max-w-2xl">
            <SearchBar
              initialLocation={initialQuery}
              initialCategory="accommodation"
              onSearch={({ location, category }) => {
                if (category === 'flatmates') {
                  navigate(`/flatmates?location=${encodeURIComponent(location)}`);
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
                    ? 'Showing Wishlist'
                    : `Wishlist (${savedIds.size})`}
                </span>
              </Button>
            )}

            {viewMode === 'all' && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="sort-properties"
                  className="text-xs font-medium text-[#172B4D]/70"
                >
                  Sort by:
                </label>
                <select
                  id="sort-properties"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-xs font-medium text-[#172B4D] focus:border-[#3F8178] focus:outline-none"
                >
                  <option value="newest">Newest First</option>
                  <option value="rent_asc">Rent: Low to High</option>
                  <option value="rent_desc">Rent: High to Low</option>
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
            mode="accommodation"
            filters={filters}
            onChange={handleFilterChange}
            onReset={handleReset}
          />
        </div>

        <div className="lg:col-span-3">
          {isLoading ? (
            <LoadingState message="Fetching Bengaluru properties..." />
          ) : properties.length === 0 ? (
            <EmptyState
              icon={Building2}
              title={
                viewMode === 'saved'
                  ? 'Your wishlist is empty'
                  : 'No matching properties found'
              }
              description={
                viewMode === 'saved'
                  ? 'Save properties you like to compare them later.'
                  : 'No available properties match your current filters. Try clearing some filters or broadening your rent range.'
              }
              actionLabel={viewMode === 'saved' ? 'Browse All Listings' : 'Reset Filters'}
              onAction={handleReset}
            />
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between text-xs text-[#172B4D]/70">
                <span>
                  Showing <strong className="text-[#172B4D]">{properties.length}</strong>{' '}
                  of <strong className="text-[#172B4D]">{pagination.totalCount}</strong>{' '}
                  available listings
                </span>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                {properties.map((property) => (
                  <PropertyCard
                    key={property._id}
                    property={property}
                    isSaved={savedIds.has(property._id)}
                    onToggleSave={handleToggleSave}
                    onAction={(item) => navigate(`/accommodation/${item._id}`)}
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

export default AccommodationPage;
