import { useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import Button from './Button';

function SearchBar({
  initialLocation = 'Bengaluru',
  initialCategory = 'accommodation',
  onSearch,
}) {
  const [location, setLocation] = useState(initialLocation);
  const [category, setCategory] = useState(initialCategory);

  const handleSubmit = (event) => {
    event.preventDefault();
    onSearch?.({ location: location.trim() || 'Bengaluru', category });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-[#172B4D]/15 bg-white p-2 shadow-sm"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex rounded-md bg-[#F7F6F2] p-1">
          <button
            type="button"
            onClick={() => setCategory('accommodation')}
            className={[
              'rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              category === 'accommodation'
                ? 'bg-[#172B4D] text-[#F7F6F2]'
                : 'text-[#172B4D]/75 hover:text-[#172B4D]',
            ].join(' ')}
          >
            Accommodation
          </button>
          <button
            type="button"
            onClick={() => setCategory('flatmates')}
            className={[
              'rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              category === 'flatmates'
                ? 'bg-[#172B4D] text-[#F7F6F2]'
                : 'text-[#172B4D]/75 hover:text-[#172B4D]',
            ].join(' ')}
          >
            Flatmates
          </button>
        </div>

        <div className="relative flex-1">
          <MapPin
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3F8178]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Search locality in Bengaluru (e.g. Indiranagar, HSR Layout)"
            aria-label="Search location in Bengaluru"
            className="w-full rounded-md border border-transparent bg-transparent py-2 pl-9 pr-3 text-sm text-[#172B4D] placeholder:text-[#172B4D]/45 focus:border-[#3F8178]/40 focus:outline-none"
          />
        </div>

        <Button type="submit" variant="teal" size="md">
          <Search className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
          Search
        </Button>
      </div>
    </form>
  );
}

export default SearchBar;
