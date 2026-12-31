import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { formatNumber } from 'utils/numbers';
import Icon from '../AppIcon';
import { HEADER_FOCUS, headerTray } from './headerStyles';
import { useClosing } from './closing';

const NavIcon = ({ icon }) => (typeof icon === 'string'
  ? <Icon name={icon} size={16} strokeWidth={2.1} />
  : React.createElement(icon, { size: 16, strokeWidth: 2.1 }));

const samePath = (pathname, path) => pathname === path;

/**
 * The top bar of the company, candidate and admin sections (Header, CandidateHeader, AdminAppBar):
 * logo, the section's links, and its controls (bell, profile...) on the right.
 * Below 1024px the links move into a menu button, together with `menuLinks`.
 *
 * - `navItems`: [{ name, path, icon, count, countTitle, lockedTitle }], icon = a lucide name or a component;
 *   a `count` above 0 shows as a small number after the name (`countTitle` = what it counts); one with a
 *   `lockedTitle` (why) shows locked.
 * - `badge`: a word after the logo that names the section (admin).
 * - `isActive(pathname, path)`: which link is the current page (default: the same path).
 * - `locked` / `lockedTitle`: all the links show locked instead of linking anywhere.
 */
const AppHeader = ({
  homePath,
  badge,
  navItems,
  isActive = samePath,
  locked = false,
  lockedTitle,
  controls,
  menuLinks = [],
}) => {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  const menu = useClosing(menuRef);

  // Like the bell and profile dropdowns: a click anywhere else closes the menu.
  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;
    const onOutside = (e) => {
      if (!menuButtonRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) {
        setIsMobileMenuOpen(false);
      }
    };
    // Escape closes it too, with focus back on the menu button.
    const onKeyDown = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      setIsMobileMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isMobileMenuOpen]);

  // The header stays mounted between the section's pages (AppLayout), so a page
  // change, from anywhere, closes the menu.
  useEffect(() => { setIsMobileMenuOpen(false); }, [location.pathname]);

  const isActivePath = (path) => isActive(location.pathname, path);

  const navItemBase = 'ui-header__nav-item';
  const mobileItemBase = 'ui-header__menu-item';
  const itemState = (active) => (active ? 'ui-header__item--active' : 'ui-header__item--idle');

  const lockedItem = (item, base) => (
    <span
      key={item?.path}
      title={locked ? lockedTitle : item.lockedTitle}
      aria-disabled="true"
      className={`${base} ui-header__item--locked`}
    >
      <Icon name="Lock" size={16} strokeWidth={2.1} />
      <span>{item?.name}</span>
    </span>
  );

  const navItem = (item, base, onClick) => (locked || item.lockedTitle ? lockedItem(item, base) : linkItem(item, base, onClick));

  const linkItem = (item, base, onClick) => (
    <Link
      key={item?.path}
      to={item?.path}
      onClick={onClick}
      aria-current={isActivePath(item?.path) ? 'page' : undefined}
      className={`${base} ui-header__item--link ${itemState(isActivePath(item?.path))} ${HEADER_FOCUS}`}
    >
      <NavIcon icon={item?.icon} />
      <span>{item?.name}</span>
      {item?.count > 0 && <span className="ui-header__count" title={item?.countTitle}>{formatNumber(item.count)}</span>}
    </Link>
  );

  const closeMenu = () => setIsMobileMenuOpen(false);

  return (
    <header className="ui-header">
      {/* Three columns from 1280px, so the nav sits in the middle of the page, not between the sides.
          From 1024px the nav stays in the bar, between the sides (the profile button drops the
          name to make room); narrower, it moves into the menu button. */}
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
            <div className={`ui-header__wordmark ${badge ? 'ui-header__wordmark--badged' : ''}`}>
              <h1 className="ui-header__title">
                Talent<span className="ui-header__title-accent">mon</span>
              </h1>
            </div>
            {badge && <span className="ui-header__badge">{badge}</span>}
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav aria-label="Main" className={`ui-header__nav ${badge ? 'ui-header__nav--badged' : ''}`}>
          {navItems?.map((item) => navItem(item, navItemBase))}
        </nav>

        {/* Right Section */}
        <div className="ui-header__end">
          {controls}

          {/* Mobile Menu Button */}
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setIsMobileMenuOpen((v) => !v)}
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
        <div ref={menu} className="ui-header__menu">
          <nav aria-label="Main" className="ui-header__menu-nav">
            {navItems?.map((item) => navItem(item, mobileItemBase, closeMenu))}
            {/* Always open, also while the links are locked (the company profile is where they unlock). */}
            {menuLinks.map((item) => linkItem(item, mobileItemBase, closeMenu))}
          </nav>
        </div>
      )}
    </header>
  );
};

export default AppHeader;
