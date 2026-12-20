import { SlidersHorizontal } from 'lucide-react';
import { BENGALURU_AREAS, PROPERTY_AMENITIES } from '../constants/bengaluru';
import Button from './Button';
import Input from './Input';

function FilterSidebar({
  mode = 'accommodation',
  filters,
  onChange,
  onReset,
}) {
  const toggleAmenity = (amenity) => {
    const current = Array.isArray(filters.amenities) ? filters.amenities : [];
    const next = current.includes(amenity)
      ? current.filter((item) => item !== amenity)
      : [...current, amenity];
    onChange({ ...filters, amenities: next });
  };

  return (
    <aside className="rounded-lg border border-[#172B4D]/12 bg-white p-5">
      <div className="flex items-center justify-between border-b border-[#172B4D]/10 pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#172B4D]">
          <SlidersHorizontal className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
          <span>Filters</span>
        </div>
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-medium text-[#3F8178] hover:underline cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="filter-locality"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[#172B4D]/70"
          >
            Bengaluru Location
          </label>
          <select
            id="filter-locality"
            value={filters.location || 'All Bengaluru'}
            onChange={(e) => onChange({ ...filters, location: e.target.value })}
            className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
          >
            <option value="All Bengaluru">All Bengaluru</option>
            {BENGALURU_AREAS.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
        </div>

        {mode === 'accommodation' ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <Input
                label="Min Rent (₹)"
                type="number"
                min={0}
                step={1000}
                placeholder="e.g. 8000"
                value={filters.minRent || ''}
                onChange={(e) => onChange({ ...filters, minRent: e.target.value })}
              />
              <Input
                label="Max Rent (₹)"
                type="number"
                min={0}
                step={1000}
                placeholder="e.g. 30000"
                value={filters.maxRent || ''}
                onChange={(e) => onChange({ ...filters, maxRent: e.target.value })}
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[#172B4D]/70">
                Property Type
              </span>
              <div className="space-y-2 text-sm text-[#172B4D]">
                {[
                  { value: 'all', label: 'All Types' },
                  { value: 'room', label: 'Private Room' },
                  { value: 'flat', label: 'Full Flat' },
                  { value: 'pg', label: 'PG / Co-living' },
                ].map((option) => (
                  <label key={option.value} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="propertyType"
                      value={option.value}
                      checked={(filters.propertyType || 'all') === option.value}
                      onChange={(e) =>
                        onChange({ ...filters, propertyType: e.target.value })
                      }
                      className="accent-[#3F8178]"
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-furnishing"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[#172B4D]/70"
              >
                Furnishing
              </label>
              <select
                id="filter-furnishing"
                value={filters.furnishingStatus || 'all'}
                onChange={(e) =>
                  onChange({ ...filters, furnishingStatus: e.target.value })
                }
                className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
              >
                <option value="all">Any Furnishing</option>
                <option value="furnished">Furnished</option>
                <option value="semi_furnished">Semi-Furnished</option>
                <option value="unfurnished">Unfurnished</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-bedrooms"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[#172B4D]/70"
              >
                Bedrooms
              </label>
              <select
                id="filter-bedrooms"
                value={filters.bedrooms || 'all'}
                onChange={(e) =>
                  onChange({ ...filters, bedrooms: e.target.value })
                }
                className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
              >
                <option value="all">Any</option>
                <option value="0">Studio / Shared</option>
                <option value="1">1 BHK / Room</option>
                <option value="2">2 BHK</option>
                <option value="3">3 BHK</option>
                <option value="4+">4+ BHK</option>
              </select>
            </div>

            <div>
              <span className="mb-2 block text-xs font-medium uppercase tracking-wide text-[#172B4D]/70">
                Amenities
              </span>
              <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1 text-sm text-[#172B4D]">
                {PROPERTY_AMENITIES.slice(0, 9).map((amenity) => {
                  const checked = (filters.amenities || []).includes(amenity);
                  return (
                    <label
                      key={amenity}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAmenity(amenity)}
                        className="h-3.5 w-3.5 accent-[#3F8178]"
                      />
                      <span className="text-xs">{amenity}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="rounded-md bg-[#F7F6F2] px-3 py-2 text-xs text-[#172B4D]/75">
              Availability: <strong className="text-[#3F8178]">Available only</strong>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <Input
                label="Min Budget (₹)"
                type="number"
                min={1000}
                step={1000}
                placeholder="e.g. 10000"
                value={filters.minBudget || ''}
                onChange={(e) => onChange({ ...filters, minBudget: e.target.value })}
              />
              <Input
                label="Max Budget (₹)"
                type="number"
                min={1000}
                step={1000}
                placeholder="e.g. 22000"
                value={filters.maxBudget || ''}
                onChange={(e) => onChange({ ...filters, maxBudget: e.target.value })}
              />
            </div>

            <div>
              <label
                htmlFor="filter-occupation"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[#172B4D]/70"
              >
                Occupation
              </label>
              <select
                id="filter-occupation"
                value={filters.occupation || 'all'}
                onChange={(e) =>
                  onChange({ ...filters, occupation: e.target.value })
                }
                className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
              >
                <option value="all">Any Occupation</option>
                <option value="working">Working Professional</option>
                <option value="studying">Student</option>
                <option value="both">Working &amp; Studying</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-food"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[#172B4D]/70"
              >
                Food Preference
              </label>
              <select
                id="filter-food"
                value={filters.foodPreference || 'all'}
                onChange={(e) =>
                  onChange({ ...filters, foodPreference: e.target.value })
                }
                className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
              >
                <option value="all">Any Preference</option>
                <option value="veg">Vegetarian</option>
                <option value="non_veg">Non-Vegetarian</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="vegan">Vegan</option>
                <option value="no_preference">No Preference</option>
              </select>
            </div>

            <Input
              label="Move-in On or Before"
              type="date"
              value={filters.moveInBy || ''}
              onChange={(e) => onChange({ ...filters, moveInBy: e.target.value })}
            />

            <div>
              <label
                htmlFor="filter-smoking"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[#172B4D]/70"
              >
                Smoking Preference
              </label>
              <select
                id="filter-smoking"
                value={filters.smokingPreference || 'all'}
                onChange={(e) =>
                  onChange({ ...filters, smokingPreference: e.target.value })
                }
                className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
              >
                <option value="all">Any</option>
                <option value="non_smoker">Non-smoker</option>
                <option value="occasional">Occasional</option>
                <option value="smoker">Smoker</option>
                <option value="no_preference">No Preference</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-sleep"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[#172B4D]/70"
              >
                Sleeping Schedule
              </label>
              <select
                id="filter-sleep"
                value={filters.sleepingSchedule || 'all'}
                onChange={(e) =>
                  onChange({ ...filters, sleepingSchedule: e.target.value })
                }
                className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
              >
                <option value="all">Any Schedule</option>
                <option value="early_bird">Early Bird</option>
                <option value="night_owl">Night Owl</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-cleanliness"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[#172B4D]/70"
              >
                Cleanliness
              </label>
              <select
                id="filter-cleanliness"
                value={filters.cleanlinessPreference || 'all'}
                onChange={(e) =>
                  onChange({ ...filters, cleanlinessPreference: e.target.value })
                }
                className="w-full rounded-md border border-[#172B4D]/20 bg-white px-3 py-2 text-sm text-[#172B4D] focus:border-[#3F8178] focus:outline-none focus:ring-2 focus:ring-[#3F8178]/25"
              >
                <option value="all">Any</option>
                <option value="very_tidy">Very Tidy</option>
                <option value="moderate">Moderate</option>
                <option value="relaxed">Relaxed</option>
              </select>
            </div>
          </>
        )}

        {onReset && (
          <Button variant="outline" size="sm" fullWidth onClick={onReset}>
            Clear All Filters
          </Button>
        )}
      </div>
    </aside>
  );
}

export default FilterSidebar;
