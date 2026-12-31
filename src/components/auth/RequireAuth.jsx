import { Navigate, useLocation } from 'react-router';
import { useCurrentUser } from '../../lib/CurrentUserContext';
import CompanySuspended from './CompanySuspended';
import NoCompanyAccess from './NoCompanyAccess';
import { AccountDeleted, AuthLoadError, AuthLoading } from './AuthStatus';

/**
 * Wrap a route element to require a signed-in Clerk session and (optionally)
 * one of `roles`. `requireCompleteProfile` additionally keeps a company with
 * an unfinished profile on its profile settings (the backend enforces the
 * same gate on the APIs these pages call). `requireOpenSearch`: pages that come
 * with Search lead to it until Search opens for the company (prelaunch). A
 * company Talentmon suspended gets that news instead of any page without
 * `allowSuspended` (the bar around the pages and Help, where support is).
 */
const RequireAuth = ({ roles, requireCompleteProfile = false, requireOpenSearch = false, allowSuspended = false, children }) => {
  const { clerkLoaded, isSignedIn, loading, loadError, accountDeleted, role, company, companyProfileComplete, companySuspended, searchOpen, refetch } = useCurrentUser();
  const location = useLocation();

  if (!clerkLoaded || loading) {
    return <AuthLoading />;
  }

  if (isSignedIn && accountDeleted) {
    return <AccountDeleted />;
  }

  // Signed in, but /auth/me didn't answer: say so instead of a blank page.
  if (isSignedIn && loadError) {
    return <AuthLoadError onRetry={() => refetch()} />;
  }

  if (!isSignedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!role) {
    // Signed in via Clerk but never finished POST /auth/complete-profile
    // (e.g. closed the tab mid-signup) — send back to pick a role.
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  // A company login with no active team seat (removed from the team).
  if (role === 'COMPANY' && !company) {
    return <NoCompanyAccess />;
  }

  if (companySuspended && !allowSuspended) {
    return <CompanySuspended />;
  }

  if (requireCompleteProfile && !companyProfileComplete) {
    return <Navigate to="/company-profile-settings" replace />;
  }

  if (requireOpenSearch && !searchOpen) {
    return <Navigate to="/candidate-search-dashboard" replace />;
  }

  return children;
};

export default RequireAuth;
