import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Building2, LogOut, Menu, MessageSquare, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from './Button';
import ConfirmDialog from './ConfirmDialog';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/accommodation', label: 'Find Accommodation' },
  { to: '/flatmates', label: 'Find Flatmates' },
  { to: '/rent-calculator', label: 'Rent Calculator' },
  { to: '/about', label: 'About Us' },
];

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setShowLogoutConfirm(false);
      setMobileMenuOpen(false);
      navigate('/login');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const navLinkClass = ({ isActive }) =>
    [
      'text-sm font-medium transition-colors duration-150',
      isActive ? 'text-[#3F8178]' : 'text-[#172B4D]/80 hover:text-[#172B4D]',
    ].join(' ');

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#172B4D]/12 bg-[#F7F6F2]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#172B4D]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#172B4D] text-[#F7F6F2]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>FlatMate</span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} className={navLinkClass} end={link.to === '/'}>
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <>
                {user?.role === 'owner' && (
                  <Link
                    to="/owner/dashboard"
                    className="rounded-md bg-[#3F8178]/12 px-3 py-2 text-xs font-semibold text-[#3F8178] hover:bg-[#3F8178]/20"
                  >
                    Owner Hub
                  </Link>
                )}
                {user?.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="rounded-md bg-[#172B4D] px-3 py-2 text-xs font-semibold text-[#F7F6F2] hover:bg-[#172B4D]/90"
                  >
                    Admin Panel
                  </Link>
                )}
                <Link
                  to="/messages"
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 text-sm font-medium text-[#172B4D]/80 hover:text-[#172B4D]"
                >
                  <MessageSquare className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
                  <span>Messages</span>
                </Link>
                <Link
                  to="/profile"
                  className="px-2.5 py-2 text-sm font-medium text-[#172B4D]/80 hover:text-[#172B4D]"
                >
                  Profile
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-md border border-[#172B4D]/15 bg-white px-3 py-2 text-sm font-medium text-[#172B4D] hover:border-[#172B4D]/35"
                >
                  <User className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
                  <span>{user?.fullName?.split(' ')[0] || 'Dashboard'}</span>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowLogoutConfirm(true)}
                >
                  <LogOut className="mr-1.5 inline h-4 w-4" aria-hidden="true" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 py-2 text-sm font-medium text-[#172B4D] hover:text-[#3F8178]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-[#172B4D] px-4 py-2 text-sm font-medium text-[#F7F6F2] transition-colors hover:bg-[#172B4D]/90"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="rounded-md p-2 text-[#172B4D] hover:bg-[#172B4D]/5 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#172B4D]/10 bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-4 flex flex-col gap-2 border-t border-[#172B4D]/10 pt-4">
              {isAuthenticated ? (
                <>
                  {user?.role === 'owner' && (
                    <Link
                      to="/owner/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-md bg-[#3F8178]/12 px-4 py-2 text-center text-sm font-semibold text-[#3F8178]"
                    >
                      Owner Dashboard
                    </Link>
                  )}
                  {user?.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-md bg-[#172B4D] px-4 py-2 text-center text-sm font-semibold text-[#F7F6F2]"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                  <Link
                    to="/messages"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md border border-[#172B4D]/20 px-4 py-2 text-center text-sm font-medium text-[#172B4D]"
                  >
                    Messages &amp; Requests
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md border border-[#172B4D]/20 px-4 py-2 text-center text-sm font-medium text-[#172B4D]"
                  >
                    My Profile
                  </Link>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md border border-[#172B4D]/20 px-4 py-2 text-center text-sm font-medium text-[#172B4D]"
                  >
                    Dashboard ({user?.fullName?.split(' ')[0] || 'Account'})
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    onClick={() => setShowLogoutConfirm(true)}
                  >
                    Logout
                  </Button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md border border-[#172B4D]/20 px-4 py-2 text-center text-sm font-medium text-[#172B4D]"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md bg-[#172B4D] px-4 py-2 text-center text-sm font-medium text-[#F7F6F2]"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <ConfirmDialog
        isOpen={showLogoutConfirm}
        title="Log out of FlatMate?"
        message="You will need to sign back in to access saved items, flatmate matches, or your dashboard."
        confirmLabel="Log out"
        isLoading={isLoggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </>
  );
}

export default Navbar;
