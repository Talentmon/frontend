import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth, useClerk } from '@clerk/react';
import { setNumberFormat } from 'utils/numbers';
import apiClient from './apiClient';
import { setTokenGetter } from './authToken';
import { clearRememberLogin, isExpiredSessionOnlyLogin } from './rememberMe';
import { clearSalaryView } from './salaryView';

const CurrentUserContext = createContext(null);

const NOBODY = { user: null, candidate: null, company: null, membership: null, adminProfile: null, launch: null };

const ROLE_HOME = {
  CANDIDATE: '/candidate-profile',
  COMPANY: '/candidate-search-dashboard',
  ADMIN: '/admin',
};

/**
 * Where a signed-in user lands. A company whose profile isn't complete yet
 * (backend `company.profileComplete`) goes to its profile settings instead —
 * everything else is locked until the required fields are saved.
 */
export function homePathFor(role, company) {
  if (role === 'COMPANY' && !company?.profileComplete) return '/company-profile-settings';
  return ROLE_HOME[role] || '/';
}

/** The name of what the backend refused a request with (its own exceptions, such as CompanySuspendedException). */
const refusal = (err) => (err?.response?.status === 403 ? err.response.data?.error : null);

/**
 * Makes the account of whoever just signed up, or closed the page right after the emailed code: as a candidate or as a
 * company, as the sign-up form left it with their login on Clerk. False if it says neither (a login made for an admin).
 */
async function finishSignUp({ role, companyName } = {}) {
  if (role !== 'CANDIDATE' && role !== 'COMPANY') return false;
  try {
    await apiClient.post('/auth/complete-profile', { role, ...(role === 'COMPANY' ? { companyName } : {}) });
  } catch (err) {
    // 409: another tab was faster.
    if (err?.response?.status !== 409) throw err;
  }
  return true;
}

/**
 * Bridges the Clerk session into apiClient (token getter) and loads our own
 * `/auth/me` (Clerk owns identity, our DB owns role/candidate/company — see
 * backend plan decision #6). Every authenticated page reads role/profile
 * from here instead of re-fetching /auth/me itself.
 */
export function CurrentUserProvider({ children }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const clerk = useClerk();
  const [state, setState] = useState({ loading: true, ...NOBODY });
  // Requests overlap (joining a team asks twice): an answer to an earlier one doesn't replace a later one's.
  const asked = useRef(0);
  const shown = useRef(0);

  useEffect(() => {
    // Register unconditionally, not gated on isSignedIn — that flag lags a
    // render behind the actual Clerk session becoming active (e.g. right
    // after setActive()), which was causing the very next API call to go
    // out with no Authorization header at all.
    // getToken() itself is safe to call anytime; it just resolves to null
    // when there's no session.
    setTokenGetter(getToken);
  }, [getToken]);

  // `silent` skips the loading flag — RequireAuth renders nothing while
  // loading, so a normal refetch from inside a protected page would unmount
  // and remount that page (losing its state) just to refresh e.g. the
  // company's name in the header after a profile save.
  const refetch = useCallback(async ({ silent = false } = {}) => {
    asked.current += 1;
    const mine = asked.current;
    const show = (next) => {
      if (mine < shown.current) return;
      shown.current = mine;
      // Before anything is drawn with the new account: every number on the page is written this person's way.
      if (typeof next !== 'function') setNumberFormat(next.user?.numberFormat);
      setState(next);
    };
    // Clerk itself, not isSignedIn: joining a team calls the refetch it had before it signed in.
    if (!clerk.session) {
      // Signed out: a salary view switched during the visit doesn't carry over to the next one.
      clearSalaryView();
      show({ loading: false, ...NOBODY });
      return;
    }
    if (!silent) setState((prev) => ({ ...prev, loading: true, error: false }));
    let data;
    try {
      ({ data } = await apiClient.get('/auth/me'));
      if (!data.user.role && (await finishSignUp(clerk.user?.unsafeMetadata))) ({ data } = await apiClient.get('/auth/me'));
    } catch (err) {
      // Pages behind RequireAuth show "Couldn't load your account" with Try again
      // instead of staying blank. Callers that await refetch still get the error.
      // A deleted account whose login is still there for a while: "This account was deleted".
      if (refusal(err) === 'AccountDeletedException') show({ loading: false, deleted: true, ...NOBODY });
      else if (!silent) show((prev) => ({ ...prev, loading: false, error: true }));
      throw err;
    }
    show({
      loading: false,
      error: false,
      user: data.user,
      candidate: data.candidate,
      company: data.company,
      membership: data.membership,
      adminProfile: data.adminProfile,
      launch: data.launch,
    });
  }, [clerk]);

  const { user } = state;
  /** Settings → Number format. The page is written the new way at once, and the old way again if it couldn't be saved. */
  const saveNumberFormat = useCallback(async (next) => {
    const before = user?.numberFormat;
    const show = (format) => {
      setNumberFormat(format);
      setState((prev) => (prev.user ? { ...prev, user: { ...prev.user, numberFormat: format } } : prev));
    };
    show(next);
    try {
      await apiClient.patch('/auth/me', { numberFormat: next });
    } catch (err) {
      show(before);
      throw err;
    }
  }, [user]);

  useEffect(() => {
    if (!isLoaded) return;
    // Signed in without "Keep me logged in" and the browser has been closed since —
    // end the session before anything renders as signed in. `loading` stays
    // true meanwhile; signOut flips isSignedIn, which re-runs this effect.
    if (isSignedIn && isExpiredSessionOnlyLogin()) {
      clearRememberLogin();
      clerk.signOut();
      return;
    }
    // A failed load is shown by RequireAuth (loadError), not thrown at nobody.
    refetch().catch(() => {});
  }, [isLoaded, isSignedIn, refetch, clerk]);

  const role = state.user?.role ?? null;
  // Signed in a moment ago, and /auth/me hasn't been asked yet.
  const unanswered = !!isSignedIn && !state.user && !state.error && !state.deleted;
  const companySuspended = !!state.company?.suspendedAt;
  // Prelaunch: until Talentmon has collected enough CVs, companies see Search but can't search yet, and what comes with it is locked.
  const searchOpen = role !== 'COMPANY' || state.launch?.open !== false;

  // Deleted, suspended, or Search closed again, while a page was open: the backend refuses its next request, and
  // /auth/me says why (RequireAuth shows it).
  useEffect(() => {
    if (!state.user) return undefined;
    const id = apiClient.interceptors.response.use(undefined, (err) => {
      const reason = err?.config?.url === '/auth/me' ? null : refusal(err);
      if (
        reason === 'AccountDeletedException' ||
        (reason === 'CompanySuspendedException' && !companySuspended) ||
        (reason === 'SearchNotOpenException' && searchOpen)
      ) refetch({ silent: true }).catch(() => {});
      return Promise.reject(err);
    });
    return () => apiClient.interceptors.response.eject(id);
  }, [state.user, companySuspended, searchOpen, refetch]);

  // The other way round nothing is refused: a page left open while Search was closed asks again when it's looked at.
  useEffect(() => {
    if (searchOpen) return undefined;
    const onVisible = () => {
      if (document.visibilityState === 'visible') refetch({ silent: true }).catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [searchOpen, refetch]);

  return (
    <CurrentUserContext.Provider
      value={{
        clerkLoaded: isLoaded,
        isSignedIn: !!isSignedIn,
        loading: !isLoaded || state.loading || unanswered,
        // /auth/me failed (offline, server down or waking up): RequireAuth offers Try again.
        loadError: !!state.error,
        // The account was deleted, and its login still works for a while (RequireAuth and the login page say so).
        accountDeleted: !!state.deleted,
        user: state.user,
        candidate: state.candidate,
        company: state.company,
        // The signed-in person's seat in that company — { id, role: OWNER|RECRUITER, name, email }.
        membership: state.membership,
        isCompanyOwner: state.membership?.role === 'OWNER',
        adminProfile: state.adminProfile,
        role,
        // Always true for non-company roles, so callers can gate on it without checking role first.
        companyProfileComplete: role !== 'COMPANY' || !!state.company?.profileComplete,
        companySuspended,
        // Whether this company can use Search, Bookmarked, Purchased and buy Credits; true for everyone else.
        searchOpen,
        // { open, goal, opensFrom, openCountries }: the prelaunch's CV goal, the first day a country can open, and the ones
        // that are open already (null: this company sees every country's candidates). null for non-company roles.
        launch: state.launch,
        refetch,
        saveNumberFormat,
      }}
    >
      {children}
    </CurrentUserContext.Provider>
  );
}

export function useCurrentUser() {
  const ctx = useContext(CurrentUserContext);
  if (!ctx) throw new Error('useCurrentUser must be used within a CurrentUserProvider');
  return ctx;
}
