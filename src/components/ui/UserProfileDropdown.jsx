import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useClerk } from '@clerk/react';
import Icon from '../AppIcon';
import { HEADER_FOCUS, headerTray } from './headerStyles';

/**
 * The profile button at the right of the bar and its menu (company, candidate and admin).
 * `items`: [{ name, path, icon, description }]; a path may carry a query (?tab=…).
 * `signOutTo`: the page signing out leads to (without it Clerk ends on the landing page).
 */
const UserProfileDropdown = ({ initials = '', name = '', email, items = [], signOutTo }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useClerk();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef?.current && !dropdownRef?.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Escape closes the menu and puts focus back on the profile button.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  // The header stays mounted between the section's pages, so a page change closes the menu.
  useEffect(() => { setIsOpen(false); }, [location.pathname]);

  const handleToggle = () => {
    setIsOpen(!isOpen);
  };

  const handleLogout = async () => {
    setIsOpen(false);
    if (signOutTo) {
      await signOut({ redirectUrl: signOutTo });
      return;
    }
    await signOut();
    navigate('/login');
  };

  const handleNavigate = (path) => {
    setIsOpen(false);
    navigate(path);
  };

  // An item whose path and query both match wins (an item that opens a tab, ?tab=…);
  // otherwise the item for the page itself, whatever its query.
  const here = location.pathname + location.search;
  const exact = items.find((item) => item?.path === here);
  const isActivePath = (path) => (exact ? exact.path === path : location.pathname === path);

  return (
    <div className="ui-profile" ref={dropdownRef}>
      {/* Profile Button */}
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        className={`ui-profile__btn ${headerTray(isOpen)} ${HEADER_FOCUS}`}
        aria-label="User profile menu"
        aria-expanded={isOpen}
      >
        <span aria-hidden="true" className="ui-profile__initial">
          {initials}
        </span>
        {/* From 1280px (below that the nav needs the room); a long name is cut at 200px and shown in full on hover. */}
        <span
          title={name}
          className="ui-profile__name"
        >
          {name}
        </span>
        <Icon
          name="ChevronDown"
          size={16}
          strokeWidth={2.2}
          className={`ui-profile__chevron ${isOpen ? 'ui-profile__chevron--open' : ''}`}
        />
      </button>
      {/* Dropdown Menu: under the button; on phones it spans the screen less a 16px gutter,
          since the menu button to the right leaves too little room for 320px. */}
      {isOpen && (
        <div className="ui-profile__menu">
          {/* Who is signed in */}
          <div className="ui-profile__head">
            <div className="ui-profile__head-row">
              <div className="ui-profile__avatar">
                <span className="ui-profile__avatar-letter">
                  {initials}
                </span>
              </div>
              <div className="ui-profile__who">
                <div className="ui-profile__company">
                  {name}
                </div>
                <div className="ui-profile__email">
                  {email}
                </div>
              </div>
            </div>
          </div>

          {/* Menu Items */}
          <div className="ui-profile__items">
            {items.map((item) => (
              <button
                key={item?.path}
                onClick={() => handleNavigate(item?.path)}
                className={`ui-profile__item ${isActivePath(item?.path) ? 'ui-profile__item--active' : ''}`}
              >
                <Icon name={item?.icon} size={18} color="var(--color-muted-foreground)" />
                <div className="ui-profile__item-text">
                  <div className="ui-profile__item-name">{item?.name}</div>
                  <div className="ui-profile__item-desc">{item?.description}</div>
                </div>
              </button>
            ))}
          </div>

          {/* Logout Section */}
          <div className="ui-profile__foot">
            <button
              onClick={handleLogout}
              className="ui-profile__signout"
            >
              <Icon name="LogOut" size={18} color="var(--color-destructive)" />
              <div className="ui-profile__item-text">
                <div className="ui-profile__signout-name">Sign out</div>
                <div className="ui-profile__item-desc">End current session</div>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfileDropdown;