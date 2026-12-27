import { useCurrentUser } from '../../lib/CurrentUserContext';
import AppHeader from './AppHeader';
import CandidateNotifications from './CandidateNotifications';
import UserProfileDropdown from './UserProfileDropdown';

const NAV_ITEMS = [
  { name: 'My CV', path: '/candidate-profile', icon: 'FileText' },
  { name: 'Companies', path: '/company-list', icon: 'Building2' },
  { name: 'My Ratings', path: '/my-ratings', icon: 'Star' },
];

const PROFILE_MENU = [
  { name: 'Settings', path: '/candidate-settings', icon: 'Settings', description: 'Account, privacy, security' },
  { name: 'Help & support', path: '/candidate-help', icon: 'HelpCircle', description: 'Get assistance' },
  { name: 'Your suggestions', path: '/candidate-suggestions', icon: 'Lightbulb', description: 'Bring Talentmon closer to your needs' },
];

const MENU_LINKS = [
  { name: 'Settings', path: '/candidate-settings', icon: 'Settings' },
];

// My CV also covers its sub-pages, Companies a company's own pages.
const isActive = (pathname, path) => {
  if (path === '/candidate-profile') return pathname.startsWith('/candidate-profile');
  if (path === '/company-list') return pathname === path || pathname.startsWith('/company-details/');
  return pathname === path;
};

/** The candidate top bar: the company bar with the candidate's links. */
const CandidateHeader = () => {
  // The real name from /auth/me, not a local copy of the CV.
  const { user, candidate } = useCurrentUser();
  const name = candidate?.name || 'Candidate';
  const initials = name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <AppHeader
      homePath="/candidate-profile"
      navItems={NAV_ITEMS}
      isActive={isActive}
      menuLinks={MENU_LINKS}
      controls={(
        <>
          <CandidateNotifications />
          <UserProfileDropdown initials={initials} name={name} email={user?.email} items={PROFILE_MENU} signOutTo="/login?tab=candidate" />
        </>
      )}
    />
  );
};

export default CandidateHeader;
