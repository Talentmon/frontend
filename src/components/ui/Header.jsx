import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../AppIcon';
import { useCurrentUser } from '../../lib/CurrentUserContext';
import CreditCounter from './CreditCounter';
import CompanyNotifications from './CompanyNotifications';
import UserProfileDropdown from './UserProfileDropdown';
import { HEADER_FOCUS, headerTray } from './headerStyles';
import CreditsIcon from './CreditsIcon';

const NavIcon = ({ icon }) => (typeof icon === 'string'
  ? <Icon name={icon} size={16} strokeWidth={2.1} />
  : React.createElement(icon, { size: 16, strokeWidth: 2.1 }));

const Header = () => {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);

  // Like the bell and profile dropdowns: a click anywhere else closes the menu.
  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;
    const onOutside = (e) => {
      if (!menuButtonRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) {
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [isMobileMenuOpen]);

  // The header stays mounted between company pages (AppLayout), so a page
  // change, from anywhere, closes the menu.
  useEffect(() => { setIsMobileMenuOpen(false); }, [location.pathname]);

  // Until the company profile is complete, every page except profile
  // settings is locked (RequireAuth + backend gate) — the nav shows that
  // instead of linking somewhere that would just bounce back.
  const { companyProfileComplete } = useCurrentUser();
  const navLocked = !companyProfileComplete;
  const lockedTitle = 'Complete your company profile to unlock';
  const homePath = navLocked ? '/company-profile-settings' : '/candidate-search-dashboard';

  const navigationItems = [
    {
      name: 'Search',
      path: '/candidate-search-dashboard',
      icon: 'Search'
    },
    {
      name: 'Bookmarked',
      path: '/bookmarked-candidates',
      icon: 'Bookmark'
    },
    {
      name: 'Purchased',
      path: '/purchased-profiles',
      icon: 'ShoppingBag'
    },
    {
      name: 'Credits',
      path: '/credit-management',
      icon: CreditsIcon
    }
  ];

  const isActivePath = (path) => {
    return location.pathname === path;
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const navItemBase = 'ui-header__nav-item';
  const mobileItemBase = 'ui-header__menu-item';
  const itemState = (active) => (active ? 'ui-header__item--active' : 'ui-header__item--idle');

  return (
    <header className="ui-header">
      {/* Three columns from 1280px, so the nav sits in the middle of the page, not between the sides.
          From 1024px the nav stays in the bar, between the sides (the profile button drops the
          company name to make room); narrower, it moves into the menu button. */}
      <div className="ui-header__bar">
        {/* Logo Section */}
        <div className="ui-header__brand">
          <Link
            to={homePath}
            aria-label="Talentmon home"
            className={`ui-header__home ${HEADER_FOCUS}`}
          >
            <div className="ui-header__logo">
              <img src="/assets/images/talentmon.png" alt="" className="ui-header__logo-img" />
            </div>
            <div className="ui-header__wordmark">
              <h1 className="ui-header__title">
                Talent<span className="ui-header__title-accent">mon</span>
              </h1>
            </div>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav
          aria-label="Main"
          className="ui-header__nav"
        >
          {navigationItems?.map((item) => navLocked ? (
            <span
              key={item?.path}
              title={lockedTitle}
              aria-disabled="true"
              className={`${navItemBase} ui-header__item--locked`}
            >
              <Icon name="Lock" size={16} strokeWidth={2.1} />
              <span>{item?.name}</span>
            </span>
          ) : (
            <Link
              key={item?.path}
              to={item?.path}
              aria-current={isActivePath(item?.path) ? 'page' : undefined}
              className={`${navItemBase} ui-header__item--link ${itemState(isActivePath(item?.path))} ${HEADER_FOCUS}`}
            >
              <NavIcon icon={item?.icon} />
              <span>{item?.name}</span>
            </Link>
          ))}
        </nav>

        {/* Right Section */}
        <div className="ui-header__end">
          {!navLocked && <CreditCounter />}
          <CompanyNotifications />
          <UserProfileDropdown />

          {/* Mobile Menu Button */}
          <button
            ref={menuButtonRef}
            type="button"
            onClick={toggleMobileMenu}
            className={`ui-header__menu-btn ${headerTray(isMobileMenuOpen)} ${HEADER_FOCUS}`}
            aria-label="Toggle mobile menu"
            aria-expanded={isMobileMenuOpen}
          >
            <Icon name={isMobileMenuOpen ? 'X' : 'Menu'} size={20} strokeWidth={1.9} />
          </button>
        </div>
      </div>
      {/* Mobile Navigation Menu: a full-width strip on phones, a panel under the menu button on wider screens */}
      {isMobileMenuOpen && (
        <div ref={menuRef} className="ui-header__menu">
          <nav aria-label="Main" className="ui-header__menu-nav">
            {navigationItems?.map((item) => navLocked ? (
              <span
                key={item?.path}
                title={lockedTitle}
                aria-disabled="true"
                className={`${mobileItemBase} ui-header__item--locked`}
              >
                <Icon name="Lock" size={16} strokeWidth={2.1} />
                <span>{item?.name}</span>
              </span>
            ) : (
              <Link
                key={item?.path}
                to={item?.path}
                onClick={() => setIsMobileMenuOpen(false)}
                aria-current={isActivePath(item?.path) ? 'page' : undefined}
                className={`${mobileItemBase} ui-header__item--link ${itemState(isActivePath(item?.path))} ${HEADER_FOCUS}`}
              >
                <NavIcon icon={item?.icon} />
                <span>{item?.name}</span>
              </Link>
            ))}

            {/* Mobile Company Profile Link */}
            <Link
              to="/company-profile-settings"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-current={isActivePath('/company-profile-settings') ? 'page' : undefined}
              className={`${mobileItemBase} ui-header__item--link ${itemState(isActivePath('/company-profile-settings'))} ${HEADER_FOCUS}`}
            >
              <Icon name="Building2" size={16} strokeWidth={2.1} />
              <span>Company Profile</span>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;
