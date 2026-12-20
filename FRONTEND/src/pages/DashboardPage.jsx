import { Link } from 'react-router-dom';
import {
  Building2,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = {
  seeker: 'Accommodation & Flatmate Seeker',
  owner: 'Property Owner',
  admin: 'Administrator',
};

function DashboardPage() {
  const { user } = useAuth();

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#172B4D]/10 pb-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
              Authenticated Account
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#172B4D]">
              Welcome, {user?.fullName}
            </h1>
            <p className="mt-1 text-sm text-[#172B4D]/70">{user?.email}</p>
          </div>

          <span className="inline-flex items-center gap-2 self-start rounded-md border border-[#3F8178]/30 bg-[#3F8178]/10 px-3 py-1.5 text-xs font-semibold text-[#3F8178]">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            {ROLE_LABELS[user?.role] || user?.role}
          </span>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/profile"
            className="rounded-lg border border-[#172B4D]/12 bg-[#F7F6F2]/60 p-5 transition-colors hover:border-[#3F8178]"
          >
            <UserCog className="h-5 w-5 text-[#3F8178]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[#172B4D]">
              Profile &amp; Preferences
            </h2>
            <p className="mt-1 text-sm text-[#172B4D]/70">
              Complete or update your age, Bengaluru areas, budget, and lifestyle preferences.
            </p>
          </Link>

          {user?.role === 'admin' ? (
            <Link
              to="/admin"
              className="rounded-lg border border-[#172B4D]/35 bg-[#172B4D]/5 p-5 transition-colors hover:border-[#172B4D]"
            >
              <ShieldCheck className="h-5 w-5 text-[#172B4D]" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-[#172B4D]">
                Admin Safety Dashboard
              </h2>
              <p className="mt-1 text-sm text-[#172B4D]/75">
                Review private reports, moderate property listings, and manage user account statuses.
              </p>
            </Link>
          ) : user?.role === 'owner' ? (
            <Link
              to="/owner/dashboard"
              className="rounded-lg border border-[#3F8178]/35 bg-[#3F8178]/8 p-5 transition-colors hover:border-[#3F8178]"
            >
              <LayoutDashboard className="h-5 w-5 text-[#3F8178]" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-[#172B4D]">
                Owner Property Dashboard
              </h2>
              <p className="mt-1 text-sm text-[#172B4D]/75">
                Add new listings, upload property photos, manage availability, and view inquiries.
              </p>
            </Link>
          ) : (
            <Link
              to="/flatmates"
              className="rounded-lg border border-[#172B4D]/12 bg-[#F7F6F2]/60 p-5 transition-colors hover:border-[#3F8178]"
            >
              <Users className="h-5 w-5 text-[#3F8178]" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-[#172B4D]">
                Find Flatmates
              </h2>
              <p className="mt-1 text-sm text-[#172B4D]/70">
                Explore compatible flatmates based on lifestyle and move-in date.
              </p>
            </Link>
          )}

          <Link
            to="/accommodation"
            className="rounded-lg border border-[#172B4D]/12 bg-[#F7F6F2]/60 p-5 transition-colors hover:border-[#3F8178]"
          >
            <Building2 className="h-5 w-5 text-[#3F8178]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[#172B4D]">
              Find Accommodation
            </h2>
            <p className="mt-1 text-sm text-[#172B4D]/70">
              Browse Bengaluru rooms, flats, and PGs with live filters and wishlist saving.
            </p>
          </Link>

          <Link
            to="/messages"
            className="rounded-lg border border-[#172B4D]/12 bg-[#F7F6F2]/60 p-5 transition-colors hover:border-[#3F8178]"
          >
            <MessageSquare className="h-5 w-5 text-[#3F8178]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[#172B4D]">
              Connections &amp; Chat
            </h2>
            <p className="mt-1 text-sm text-[#172B4D]/70">
              Manage pending flatmate requests and message accepted connections in real time.
            </p>
          </Link>
        </div>

        <div className="mt-6 flex items-center gap-2 rounded-md border border-[#172B4D]/10 bg-[#F7F6F2]/40 px-4 py-3 text-xs text-[#172B4D]/75">
          <ShieldCheck className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
          <span>
            Signed in via secure HTTP-only JWT cookie. Account status:{' '}
            <strong className="capitalize text-[#172B4D]">
              {user?.accountStatus || 'active'}
            </strong>
            .
          </span>
        </div>
      </div>
    </section>
  );
}

export default DashboardPage;
