import { Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';

function Footer() {
  return (
    <footer className="border-t border-[#172B4D]/12 bg-[#172B4D] text-[#F7F6F2]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5 text-lg font-bold">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#3F8178] text-white">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>FlatMate</span>
            </Link>
            <p className="mt-2 max-w-sm text-sm text-[#F7F6F2]/75">
              Find Your Space. Find Your People. Built for students, working
              professionals, and newcomers settling into Bengaluru.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#F7F6F2]/85"
          >
            <Link to="/rent-calculator" className="hover:text-white hover:underline">
              Rent Calculator
            </Link>
            <Link to="/about" className="hover:text-white hover:underline">
              About
            </Link>
            <Link to="/contact" className="hover:text-white hover:underline">
              Contact
            </Link>
            <Link to="/privacy" className="hover:text-white hover:underline">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-white hover:underline">
              Terms and Conditions
            </Link>
          </nav>
        </div>

        <div className="mt-8 border-t border-[#F7F6F2]/15 pt-6 text-xs text-[#F7F6F2]/65">
          © {new Date().getFullYear()} FlatMate — Bengaluru, India.
        </div>
      </div>
    </footer>
  );
}

export default Footer;
