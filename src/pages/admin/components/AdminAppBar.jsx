import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import AppHeader from 'components/ui/AppHeader';
import UserProfileDropdown from 'components/ui/UserProfileDropdown';
import { getMe, getNewSuggestionCount, getOpenReportCount, getOpenSupportCount, getPendingMatchCount } from '../adminApi';

const PROFILE_MENU = [
  { name: 'Notifications', path: '/admin/notifications', icon: 'Megaphone', description: 'Write to everyone, or to one account' },
  { name: 'Settings', path: '/admin/settings', icon: 'Settings', description: 'Profile, security & credit packages' },
];

const MENU_LINKS = [
  { name: 'Notifications', path: '/admin/notifications', icon: 'Megaphone' },
  { name: 'Settings', path: '/admin/settings', icon: 'Settings' },
];

const counted = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/**
 * The admin top bar: the company and candidate bar with the admin's links
 * (AdminLayout keeps it mounted between pages). The Companies link carries the
 * number of "returning company" suggestions waiting for a yes/no; the
 * Suggestions link the number of product suggestions still marked New (both
 * boards); the Reviews link the number of reported reviews still to decide;
 * the Support link the requests still waiting for an answer.
 * A page that has fresher values passes them in (useAdminBar).
 */
const AdminAppBar = ({ name, pendingMatches, newSuggestions, openReports, openSupport }) => {
  const { pathname } = useLocation();
  const [me, setMe] = useState(null);
  const [fetchedPending, setFetchedPending] = useState(0);
  const [fetchedNew, setFetchedNew] = useState(0);
  const [fetchedReports, setFetchedReports] = useState(0);
  const [fetchedSupport, setFetchedSupport] = useState(0);

  // Re-read the name and counts on every page change, as a fresh page load used
  // to (so a name saved in Settings shows on the next page).
  useEffect(() => {
    getMe().then(setMe).catch(() => {});
    getPendingMatchCount().then(setFetchedPending).catch(() => {});
    getNewSuggestionCount().then(setFetchedNew).catch(() => {});
    getOpenReportCount().then(setFetchedReports).catch(() => {});
    getOpenSupportCount().then(setFetchedSupport).catch(() => {});
  }, [pathname]);

  const pending = pendingMatches ?? fetchedPending;
  const fresh = newSuggestions ?? fetchedNew;
  const reports = openReports ?? fetchedReports;
  const support = openSupport ?? fetchedSupport;

  const navItems = [
    { name: 'Dashboard', path: '/admin', icon: 'LayoutDashboard' },
    { name: 'Companies', path: '/admin/companies', icon: 'Building2', count: pending, countTitle: counted(pending, 'possible returning company', 'possible returning companies') },
    { name: 'Candidates', path: '/admin/candidates', icon: 'Users' },
    { name: 'Countries', path: '/admin/countries', icon: 'Globe' },
    { name: 'Suggestions', path: '/admin/suggestions', icon: 'Lightbulb', count: fresh, countTitle: counted(fresh, 'new suggestion', 'new suggestions') },
    { name: 'Reviews', path: '/admin/reviews', icon: 'Star', count: reports, countTitle: counted(reports, 'report to decide', 'reports to decide') },
    { name: 'Support', path: '/admin/support', icon: 'LifeBuoy', count: support, countTitle: counted(support, 'request waiting for an answer', 'requests waiting for an answer') },
  ];

  // The name from the admin profile (Settings → Profile), or "Admin" until one is entered.
  const displayName = (name || me?.name || '').trim() || 'Admin';

  return (
    <AppHeader
      homePath="/admin"
      badge="Admin"
      navItems={navItems}
      menuLinks={MENU_LINKS}
      controls={(
        <UserProfileDropdown
          initials={displayName.charAt(0).toUpperCase()}
          name={displayName}
          email={me?.email}
          items={PROFILE_MENU}
        />
      )}
    />
  );
};

export default AdminAppBar;
