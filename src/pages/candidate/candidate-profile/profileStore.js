// A local copy of the candidate's CV state, so the profile and the editor can draw
// before GET /candidates/me answers. Kept per user, so two candidates sharing a
// browser never see each other's data. v2: the v1 copy was shared by everyone on
// the browser and could still hold the editor's old sample profile, so it is no
// longer read (and is removed the first time this runs).
const KEY_PREFIX = 'tc_candidate_profile_v2:';
const OLD_KEY = 'tc_candidate_profile_v1';

function dropOldCopy() {
  try {
    localStorage.removeItem(OLD_KEY);
  } catch {
    // storage blocked: nothing to remove
  }
}

export function loadProfile(userId) {
  dropOldCopy();
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(KEY_PREFIX + userId);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveProfile(userId, state) {
  if (!userId) return;
  try {
    localStorage.setItem(KEY_PREFIX + userId, JSON.stringify(state));
  } catch {
    // localStorage can be unavailable (private mode, quota exceeded) — persistence is best-effort
  }
}
