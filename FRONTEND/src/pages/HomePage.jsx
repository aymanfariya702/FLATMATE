import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Compass,
  Layers,
  MapPin,
  ShieldAlert,
  SlidersHorizontal,
  UserPlus,
  Users,
} from 'lucide-react';
import heroApartmentImg from '../assets/hero-apartment.jpg';
import FlatmateCard from '../components/FlatmateCard';
import PropertyCard from '../components/PropertyCard';
import SearchBar from '../components/SearchBar';
import {
  DEMO_FLATMATE_PREVIEWS,
  DEMO_PROPERTIES,
} from '../data/demoLandingData';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Create your profile',
    description:
      'Sign up as a seeker or property owner and set your Bengaluru localities, monthly budget, food preferences, and daily routine.',
    icon: UserPlus,
  },
  {
    step: '02',
    title: 'Explore accommodation or flatmates',
    description:
      'Browse rooms, flats, and PGs or compare compatible flatmate profiles filtered by lifestyle and move-in date.',
    icon: Compass,
  },
  {
    step: '03',
    title: 'Connect and find your match',
    description:
      'Save shortlisted options, send contact requests, and coordinate directly with owners or potential flatmates.',
    icon: Users,
  },
];

const WHY_CHOOSE_FEATURES = [
  {
    title: 'Accommodation and flatmates in one platform',
    description:
      'Search for verified rooms, flats, and PGs alongside compatible flatmates without switching between scattered groups.',
    icon: Layers,
  },
  {
    title: 'Preference-based matching',
    description:
      'Compare budget range, preferred Bengaluru neighbourhoods, food habits, smoking preferences, and sleep schedules.',
    icon: SlidersHorizontal,
  },
  {
    title: 'Easy property discovery',
    description:
      'Filter listings cleanly by monthly rent, deposit, property type, amenities, and real-time availability status.',
    icon: Building2,
  },
  {
    title: 'User reporting and safety features',
    description:
      'Built-in reporting tools let you flag suspicious listings or accounts for administrative review.',
    icon: ShieldAlert,
  },
];

function HomePage() {
  const navigate = useNavigate();

  const handleHeroSearch = ({ location, category }) => {
    const query = encodeURIComponent(location || 'Bengaluru');
    if (category === 'flatmates') {
      navigate(`/flatmates?location=${query}`);
      return;
    }
    navigate(`/accommodation?location=${query}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[#172B4D]/10 bg-[#F7F6F2]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-md border border-[#3F8178]/30 bg-white px-3 py-1 text-xs font-medium text-[#172B4D]">
              <MapPin className="h-3.5 w-3.5 text-[#3F8178]" aria-hidden="true" />
              <span>Now serving Bengaluru, India</span>
            </div>

            <h1 className="mt-5 text-4xl font-bold tracking-tight text-[#172B4D] sm:text-5xl">
              Find Your Space.
              <span className="block text-[#3F8178]">Find Your People.</span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#172B4D]/80">
              FlatMate helps students, working professionals, and newcomers
              relocating to Bengaluru discover rooms, flats, and PGs—and match
              with flatmates who fit their lifestyle and budget.
            </p>

            <div className="mt-6 max-w-xl">
              <SearchBar
                initialLocation="Bengaluru"
                initialCategory="accommodation"
                onSearch={handleHeroSearch}
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/accommodation"
                className="inline-flex items-center gap-2 rounded-md bg-[#172B4D] px-5 py-2.5 text-sm font-medium text-[#F7F6F2] transition-colors hover:bg-[#172B4D]/90"
              >
                <Building2 className="h-4 w-4" aria-hidden="true" />
                <span>Find Accommodation</span>
              </Link>
              <Link
                to="/flatmates"
                className="inline-flex items-center gap-2 rounded-md border border-[#172B4D]/25 bg-white px-5 py-2.5 text-sm font-medium text-[#172B4D] transition-colors hover:border-[#172B4D]"
              >
                <Users className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
                <span>Find Flatmates</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-lg border border-[#172B4D]/12 bg-white p-2 shadow-sm">
              <img
                src={heroApartmentImg}
                alt="Sunlit modern 2BHK apartment living room in Bengaluru"
                className="aspect-[4/3] w-full rounded object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
            How It Works
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#172B4D] sm:text-3xl">
            Three clear steps to settle into Bengaluru
          </h2>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-lg border border-[#172B4D]/12 bg-white p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#F7F6F2] text-[#3F8178]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-[#172B4D]/45">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#172B4D]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#172B4D]/75">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Find Your Accommodation */}
      <section className="border-y border-[#172B4D]/10 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
                  Find Your Accommodation
                </p>
                <span className="rounded border border-[#172B4D]/20 bg-[#F7F6F2] px-2 py-0.5 text-[11px] font-medium text-[#172B4D]">
                  Demo Data
                </span>
              </div>
              <h2 className="mt-2 text-2xl font-bold text-[#172B4D] sm:text-3xl">
                Rooms, flats, and PGs across Bengaluru
              </h2>
            </div>

            <Link
              to="/accommodation"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3F8178] hover:underline"
            >
              <span>Explore accommodation</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {DEMO_PROPERTIES.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                isDemo
                onAction={() => navigate('/accommodation')}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Find Your Flatmate */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
                Find Your Flatmate
              </p>
              <span className="rounded border border-[#172B4D]/20 bg-white px-2 py-0.5 text-[11px] font-medium text-[#172B4D]">
                Demo Data · Sample Compatibility
              </span>
            </div>
            <h2 className="mt-2 text-2xl font-bold text-[#172B4D] sm:text-3xl">
              Match on budget, locality, and daily routine
            </h2>
          </div>

          <Link
            to="/flatmates"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3F8178] hover:underline"
          >
            <span>Browse flatmate profiles</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {DEMO_FLATMATE_PREVIEWS.map((mate) => (
            <FlatmateCard
              key={mate.id}
              flatmate={mate}
              isDemo
              onAction={() => navigate('/flatmates')}
            />
          ))}
        </div>
      </section>

      {/* Why Choose FlatMate */}
      <section className="border-t border-[#172B4D]/10 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
              Why Choose FlatMate
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#172B4D] sm:text-3xl">
              Designed for clarity, compatibility, and safety
            </h2>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {WHY_CHOOSE_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="flex gap-4 rounded-lg border border-[#172B4D]/12 bg-[#F7F6F2]/55 p-6"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#172B4D] text-[#F7F6F2]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-[#172B4D]">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#172B4D]/75">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Call To Action */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-col justify-between gap-6 rounded-lg border border-[#172B4D]/15 bg-[#172B4D] px-6 py-10 text-[#F7F6F2] sm:px-10 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold sm:text-3xl">
              Ready to find your space in Bengaluru?
            </h2>
            <p className="mt-2 text-sm text-[#F7F6F2]/80">
              Create your FlatMate account to set your preferences, explore
              listings, or post a room or flat for rent.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/register"
              className="rounded-md bg-[#3F8178] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#3F8178]/90"
            >
              Get Started
            </Link>
            <Link
              to="/login"
              className="rounded-md border border-[#F7F6F2]/30 px-5 py-2.5 text-sm font-medium text-[#F7F6F2] transition-colors hover:bg-[#F7F6F2]/10"
            >
              Login
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
