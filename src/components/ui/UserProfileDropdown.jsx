import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useClerk } from '@clerk/clerk-react';
import Icon from '../AppIcon';
import { useCurrentUser } from '../../lib/CurrentUserContext';
import { HEADER_FOCUS, headerTray } from './headerStyles';

const UserProfileDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useClerk();
  const { company } = useCurrentUser();
  const companyName = company?.name || '';

  const menuItems = [
    {
      name: 'Company Profile',
      path: '/company-profile-settings',
      icon: 'Building2',
      description: 'Manage company settings'
    },
    {
      name: 'Help & Support',
      path: '/help',
      icon: 'HelpCircle',
      description: 'Get assistance'
    },
    {
      name: 'Your suggestions',
      path: '/suggestions',
      icon: 'Lightbulb',
      description: 'Bring Talentmon closer to your needs'
    }
  ];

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

  // The header stays mounted between company pages, so a page change closes the menu.
  useEffect(() => { setIsOpen(false); }, [location.pathname]);

  const handleToggle = () => {
    setIsOpen(!isOpen);
  };

  const handleLogout = async () => {
    setIsOpen(false);
    await signOut();
    navigate('/login');
  };

  const handleNavigate = (path) => {
    setIsOpen(false);
    navigate(path);
  };

  const isActivePath = (path) => {
    return location.pathname === path;
  };

  return (
    <div className="ui-profile" ref={dropdownRef}>
      {/* Profile Button */}
      <button
        type="button"
        onClick={handleToggle}
        className={`ui-profile__btn ${headerTray(isOpen)} ${HEADER_FOCUS}`}
        aria-label="User profile menu"
        aria-expanded={isOpen}
      >
        <span aria-hidden="true" className="ui-profile__initial">
          {companyName.charAt(0).toUpperCase()}
        </span>
        {/* From 1280px (below that the nav needs the room); a long name is cut at 200px and shown in full on hover. */}
        <span
          title={companyName}
          className="ui-profile__name"
        >
          {companyName}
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
          {/* Company Info Header */}
          <div className="ui-profile__head">
            <div className="ui-profile__head-row">
              <div className="ui-profile__avatar">
                <span className="ui-profile__avatar-letter">
                  {companyName.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="ui-profile__who">
                <div className="ui-profile__company">
                  {companyName}
                </div>
                <div className="ui-profile__email">
                  {company?.email}
                </div>
              </div>
            </div>
          </div>

          {/* Menu Items */}
          <div className="ui-profile__items">
            {menuItems?.map((item) => (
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
                <div className="ui-profile__signout-name">Sign Out</div>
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