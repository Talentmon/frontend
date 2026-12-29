import { useCurrentUser } from '../../lib/CurrentUserContext';
import AppHeader from './AppHeader';
import CreditCounter from './CreditCounter';
import CompanyNotifications from './CompanyNotifications';
import UserProfileDropdown from './UserProfileDropdown';
import CreditsIcon from './CreditsIcon';

const NAV_ITEMS = [
  { name: 'Search', path: '/candidate-search-dashboard', icon: 'Search' },
  { name: 'Bookmarked', path: '/bookmarked-candidates', icon: 'Bookmark' },
  { name: 'Purchased', path: '/purchased-profiles', icon: 'ShoppingBag' },
  { name: 'Credits', path: '/credit-management', icon: CreditsIcon },
];

// Prelaunch: Search shows what's coming and Credits what they'll cost; these two have nothing to show yet.
const PRELAUNCH_NAV_ITEMS = NAV_ITEMS.map((item) => (
  ['/bookmarked-candidates', '/purchased-profiles'].includes(item.path) ? { ...item, lockedTitle: 'Opens together with Search' } : item
));

const PROFILE_MENU = [
  { name: 'Company profile', path: '/company-profile-settings', icon: 'Building2', description: 'Manage company settings' },
  { name: 'Help & support', path: '/help', icon: 'HelpCircle', description: 'Get assistance' },
  { name: 'Your suggestions', path: '/suggestions', icon: 'Lightbulb', description: 'Bring Talentmon closer to your needs' },
];

const MENU_LINKS = [
  { name: 'Company profile', path: '/company-profile-settings', icon: 'Building2' },
];

/** The company top bar. */
const Header = () => {
  // Until the company profile is complete, every page except profile
  // settings is locked (RequireAuth + backend gate) — the nav shows that
  // instead of linking somewhere that would just bounce back. The same while
  // Talentmon has the company suspended.
  const { company, companyProfileComplete, companySuspended, searchOpen } = useCurrentUser();
  const navLocked = !companyProfileComplete || companySuspended;
  const companyName = company?.name || '';

  // Every company page's browser tab says just "Talentmon" (user, 2026-12-08); the pages set no title of their own.
  return (
    <>
      <title>Talentmon</title>
      <AppHeader
        homePath={navLocked ? '/company-profile-settings' : '/candidate-search-dashboard'}
        navItems={searchOpen ? NAV_ITEMS : PRELAUNCH_NAV_ITEMS}
        locked={navLocked}
        lockedTitle={companySuspended ? 'Your company’s account is suspended' : 'Complete your company profile to unlock'}
        menuLinks={MENU_LINKS}
        controls={(
          <>
            {!navLocked && searchOpen && <CreditCounter />}
            <CompanyNotifications />
            <UserProfileDropdown
              initials={companyName.charAt(0).toUpperCase()}
              name={companyName}
              email={company?.email}
              items={PROFILE_MENU}
            />
          </>
        )}
      />
    </>
  );
};

export default Header;
