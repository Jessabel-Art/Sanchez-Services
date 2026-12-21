// src/components/common/Header.jsx
import React, { useState, useEffect, useCallback, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, Phone, MapPin, Clock } from "lucide-react";
import { useBusinessRules, businessHoursShort } from "@/hooks/useBusinessRules";
import { motion, AnimatePresence } from "framer-motion";
// Trimmed, web-sized copy of logo-primary.png (the original has ~30% empty padding and is 2 MB)
import headerLogo from "@/assets/logo/logo-header.png";
import { useAdminAuth } from "@/pages/admin/hooks/useAdminAuth";

const Header = () => {
  const rules = useBusinessRules();
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  const lastFocusedRef = useRef(null);
  const wasOpenRef = useRef(false);

  const { isAdmin } = useAdminAuth();
  const showAdminLink = !!isAdmin;

  const handleCallClick = () => {
    window.location.href = "tel:14016586708";
  };

  const closeMenu = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    closeMenu();
  }, [location.pathname, closeMenu]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        menuButtonRef.current?.focus();
      }
      wasOpenRef.current = false;
      return undefined;
    }

    wasOpenRef.current = true;
    lastFocusedRef.current = document.activeElement;

    const focusableSelector = [
      'a[href]',
      'button:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
    ].join(',');

    const focusFirstItem = () => {
      const focusable = menuRef.current?.querySelectorAll(focusableSelector);
      focusable?.[0]?.focus();
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setIsOpen(false);
        return;
      }

      if (e.key !== "Tab") return;

      const focusable = Array.from(
        menuRef.current?.querySelectorAll(focusableSelector) || []
      );

      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    const frame = window.requestAnimationFrame(focusFirstItem);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const navLinkClass = ({ isActive }) =>
    `text-[15px] text-plum/85 hover:text-plum transition-colors duration-200 font-medium py-1 border-b-2 ${
      isActive ? "border-gold" : "border-transparent"
    }`;

  const mobileNavLinkClass = ({ isActive }) =>
    `block py-3 text-2xl text-plum hover:text-gold transition-colors duration-300 font-medium ${
      isActive ? "text-gold" : ""
    }`;

  const menuVariants = {
    closed: { opacity: 0, y: "-8%" },
    open: {
      opacity: 1,
      y: "0%",
      transition: { duration: 0.28, ease: "easeInOut" },
    },
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-plum/10 shadow-[0_1px_12px_rgba(88,15,65,0.06)]">
      {/* Utility bar: contact essentials, desktop only */}
      <div className="hidden md:block bg-plum text-white/90 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Serving all of Rhode Island &amp; Massachusetts
          </span>
          <span className="flex items-center gap-5">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              Business hours: {businessHoursShort(rules)}
            </span>
            <a href="tel:+14016586708" className="flex items-center gap-1.5 font-semibold text-white hover:text-gold">
              <Phone className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              (401) 658-6708
            </a>
          </span>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[4.5rem] sm:h-20">
          {/* Left: Brand */}
          <Link
            to="/"
            className="flex items-center gap-3"
            aria-label="Sanchez Services home"
          >
            <img
              src={headerLogo}
              alt="Sanchez Services"
              className="h-11 sm:h-12 md:h-[3.75rem] w-auto shrink-0"
              width={303}
              height={240}
              loading="eager"
            />
          </Link>

          {/* Right: Navigation + CTA */}
          <nav aria-label="Main" className="hidden md:flex items-center gap-8">
            <NavLink to="/" className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/services" className={navLinkClass}>
              Services
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>

            {/* Admin-only link (visible only for allowed emails) */}
            {showAdminLink && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}

            <div className="flex items-center gap-3 pl-2">
              <Button
                asChild
                variant="outline"
                className="rounded-full border-plum/25 text-plum hover:bg-plum/5 px-5"
              >
                <Link to="/portal">My Account</Link>
              </Button>
              <Button
                asChild
                className="bg-gold hover:bg-gold/90 text-white rounded-full px-5 shadow-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gold/60"
              >
                <Link to="/book">Book Now</Link>
              </Button>
            </div>
          </nav>

          {/* Mobile actions (call + menu) */}
          <div className="md:hidden flex items-center gap-2">
            <Button
              size="icon"
              variant="outline"
              className="rounded-full border-gold text-gold hover:bg-gold/10 focus-visible:ring-2 focus-visible:ring-gold/60"
              onClick={handleCallClick}
              aria-label="Call Sanchez Services at 401-658-6708"
            >
              <Phone className="h-5 w-5" />
            </Button>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setIsOpen((v) => !v)}
              className="text-plum p-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
              aria-label={isOpen ? "Close menu" : "Open menu"}
              aria-expanded={isOpen}
              aria-controls="mobile-menu"
              aria-haspopup="dialog"
            >
              {isOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={menuRef}
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-menu-title"
            variants={menuVariants}
            initial="closed"
            animate="open"
            exit="closed"
            className="md:hidden absolute top-full left-0 w-full bg-white/98 backdrop-blur-lg shadow-xl border-b border-plum/10"
          >
            <div className="flex flex-col items-center space-y-4 py-8">
              <h2 id="mobile-menu-title" className="sr-only">
                Main navigation
              </h2>
              <img
                src={headerLogo}
                alt="Sanchez Services"
                className="h-14 sm:h-18 w-auto mb-2"
                width={224}
                height={56}
                loading="eager"
              />

              <NavLink
                to="/"
                className={mobileNavLinkClass}
                onClick={closeMenu}
              >
                Home
              </NavLink>
              <NavLink
                to="/services"
                className={mobileNavLinkClass}
                onClick={closeMenu}
              >
                Services
              </NavLink>
              <NavLink
                to="/contact"
                className={mobileNavLinkClass}
                onClick={closeMenu}
              >
                Contact
              </NavLink>

              {/* Admin-only mobile link */}
              {showAdminLink && (
                <NavLink
                  to="/admin"
                  className={mobileNavLinkClass}
                  onClick={closeMenu}
                >
                  Admin Dashboard
                </NavLink>
              )}

              <div className="pt-2 flex flex-col items-center gap-4 w-full px-8">
                <Button
                  asChild
                  className="w-full bg-gold hover:bg-gold/90 text-white rounded-full text-lg py-3 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gold/60"
                >
                  <Link to="/portal" onClick={closeMenu}>
                    My Account
                  </Link>
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Header;
