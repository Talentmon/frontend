import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router';
import BookmarkedCandidatesHeader from './components/BookmarkedCandidatesHeader';
import BookmarkedCandidatesFilters from './components/BookmarkedCandidatesFilters';
import BookmarkedFilterSidebar from './components/BookmarkedFilterSidebar';
import CvSide from '../candidate-filters/CvSide';
import BookmarkedResultsBar, { SORT_VALUES } from './components/BookmarkedResultsBar';
import ReorderScopeModal from './components/ReorderScopeModal';
import BulkActionsToolbar, { BulkUnlockedModal } from './components/BulkActionsToolbar';
import BookmarkedCandidatesGrid from './components/BookmarkedCandidatesGrid';
import EmptyBookmarksState from './components/EmptyBookmarksState';
import Toast from 'components/ui/Toast';
import { CandidatesPageSkeleton } from '../candidate-search-dashboard/components/CandidateCardsSkeleton';
import UnlockConfirmModal from '../candidate-search-dashboard/components/UnlockConfirmModal';
import BuyCreditsModal from '../candidate-search-dashboard/components/BuyCreditsModal';
import CandidatePreviewDrawer from '../candidate-search-dashboard/components/CandidatePreviewDrawer';
import Icon from 'components/AppIcon';
import { formatNumber } from 'utils/numbers';
import ContentSwap from 'components/ui/ContentSwap';
import { ListSearch } from '../candidate-filters/CandidateFilterBar';
import { COMMON_EMPTY, applyCommonFilters, commonOptions } from '../candidate-filters/commonFilters';
import { commonFields } from '../candidate-filters/commonFields';
import { makeTextMatcher } from 'utils/skillMatch';
import { useCatalog } from 'utils/catalog';
import { CV_PUSH_BREAKPOINT, useMinWidth } from '../candidate-filters/cvLayout';
import cf from '../candidate-filters/candidateFilters.module.scss';
import { hasCredits, lacksCredits, setCreditBalance, useCreditBalance } from 'lib/creditBalance';
import { salaryBase, useSalaryView } from 'lib/salaryView';
import { useExchangeRates } from 'utils/exchangeRateService';
import {
  listBookmarks,
  getBookmarkLimit,
  bookmarkToFrontend,
  removeBookmark,
  addBookmarkNote,
  updateNote,
  deleteNote,
  reorderBookmarks,
  getBookmarksSort,
  saveBookmarksSort,
  bulkUnlockBookmarks,
  unlockCandidate,
  revealedToFrontend,
  recordCvView,
  UNLOCK_COST,
} from './bookmarksApi';
import styles from './styles/bookmarked.module.scss';
import { cn } from 'utils/cn';
import shell from 'styles/pageShell.module.scss';

// Search's filters (shared with Purchased) plus Saved by (beside Sort): the teammates picked, empty = everyone.
const EMPTY_FILTERS = { ...COMMON_EMPTY, savedBy: [] };

const BookmarkedCandidatesPage = () => {
  const navigate = useNavigate();

  const [allBookmarkedCandidates, setAllBookmarkedCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  // The list couldn't be loaded: an error with Try again, not the empty-list welcome.
  const [loadError, setLoadError] = useState(false);
  const [selectedCandidates, setSelectedCandidates] = useState([]);
  const [selectionMode, setSelectionMode] = useState(false);
  // Reordering, a mode of its own (user, 2026-12-21): null, or
  // { scope: 'all' | 'filtered', original: Map(id → sortIndex), prevSort, moved, saving, count, pausedFilters }.
  const [reorder, setReorder] = useState(null);
  const reorderMode = !!reorder;
  // "Reorder with filters on?": null, or { lines, shown, total, shownMap }.
  const [askScope, setAskScope] = useState(null);
  // A card is being dragged (or settling into its place): Escape is the drag's, not Cancel's.
  const draggingRef = useRef(false);
  // Recently saved, or the Sort this member picked last (their own setting, on the server).
  const [sortBy, setSortBy] = useState('bookmarked-date-desc');
  const { balance: creditBalance } = useCreditBalance();
  const [bookmarkLimit, setBookmarkLimit] = useState(10);
  const [personalLimit, setPersonalLimit] = useState(0);
  const [overflowDeadline, setOverflowDeadline] = useState(null);
  const [unlockTarget, setUnlockTarget] = useState(null);
  // Who a bulk unlock just unlocked. Shown here, not in the toolbar: unlocking
  // every bookmark empties the list and takes the toolbar with it.
  const [bulkUnlocked, setBulkUnlocked] = useState(null);
  const [previewId, setPreviewId] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  // Net or gross, per month or per year, and the salary filter's currency (shared with Search and Purchased).
  const [salaryView] = useSalaryView();
  // Today's rates for the salary filter; the list is filtered again when they arrive.
  const exchangeRates = useExchangeRates();
  // And the skill, industry and certificate lists the filters go by.
  const catalog = useCatalog();
  const isPushWide = useMinWidth(CV_PUSH_BREAKPOINT);
  const roomyBar = useMinWidth(768);

  // The list and this member's Sort arrive together, so the cards show in that order at once.
  const loadBookmarks = () => {
    setLoading(true);
    setLoadError(false);
    Promise.all([listBookmarks(), getBookmarksSort().catch(() => null)])
      .then(([rows, savedSort]) => {
        setAllBookmarkedCandidates(rows.map(bookmarkToFrontend));
        if (SORT_VALUES.includes(savedSort)) setSortBy(savedSort);
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookmarks();
    getBookmarkLimit()
      .then(({ limit, personalLimit: personal, overflowDeadline: deadline }) => {
        setBookmarkLimit(limit);
        setPersonalLimit(personal || 0);
        setOverflowDeadline(deadline || null);
      })
      .catch(() => {});
  }, []);

  // Everyone who saved at least one candidate, with how many — Saved by (beside
  // Sort) only shows up once there are two or more of them.
  const recruiterOptions = useMemo(() => {
    const byId = new Map();
    allBookmarkedCandidates.forEach((c) => {
      if (!c?.bookmarkedById) return;
      const entry = byId.get(c.bookmarkedById) || { value: c.bookmarkedById, label: c.bookmarkedBy, count: 0 };
      entry.count += 1;
      byId.set(c.bookmarkedById, entry);
    });
    return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [allBookmarkedCandidates]);

  // What the filter lists offer: only what the bookmarked candidates have, with counts.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- commonOptions reads the catalog
  const filterOpts = useMemo(() => commonOptions(allBookmarkedCandidates), [allBookmarkedCandidates, catalog]);

  // Drop a pick whose last bookmark was removed, so it can't keep the list empty.
  useEffect(() => {
    setFilters((prev) => {
      const next = prev.savedBy.filter((id) => recruiterOptions.some((o) => o.value === id));
      return next.length === prev.savedBy.length ? prev : { ...prev, savedBy: next };
    });
  }, [recruiterOptions]);

  // Apply filters and sorting. Worked out while rendering (not in an effect), so a card dropped in
  // a new place is drawn there in the same frame. Reordering the whole list pauses the filters.
  const pauseFilters = reorder?.scope === 'all';
  const filteredCandidates = useMemo(() => {
    const shownBy = pauseFilters ? EMPTY_FILTERS : filters;
    let filtered = [...allBookmarkedCandidates];

    if (shownBy.savedBy.length > 0) {
      filtered = filtered.filter((candidate) => shownBy.savedBy.includes(candidate?.bookmarkedById));
    }

    // Search, as on the Search page: city and country by any part of the name; positions
    // (headline and jobs), skills, job descriptions and summary by whole words (utils/skillMatch).
    // (Bookmarked candidates are never unlocked - those move to Purchased - so there's no name to search.)
    if (shownBy?.search?.trim()) {
      const searchTerm = shownBy.search.trim().toLowerCase();
      const matchesText = makeTextMatcher(shownBy.search);
      filtered = filtered?.filter(candidate =>
        candidate?.location?.toLowerCase()?.includes(searchTerm) ||
        candidate?.country?.toLowerCase()?.includes(searchTerm) ||
        matchesText(candidate)
      );
    }

    // Search's filters, matched as Search's backend does (candidate-filters/commonFilters.js).
    filtered = applyCommonFilters(filtered, shownBy, salaryView);

    // Apply sorting
    filtered?.sort((a, b) => {
      switch (sortBy) {
        case 'bookmarked-date-desc':
          return new Date(b.bookmarkedDate) - new Date(a.bookmarkedDate);
        case 'bookmarked-date-asc':
          return new Date(a.bookmarkedDate) - new Date(b.bookmarkedDate);
        case 'experience-desc':
          return b?.experience - a?.experience;
        case 'experience-asc':
          return a?.experience - b?.experience;
        case 'salary-desc':
          return (salaryBase(b?.expectedSalary, salaryView) || 0) - (salaryBase(a?.expectedSalary, salaryView) || 0);
        case 'salary-asc':
          return (salaryBase(a?.expectedSalary, salaryView) || 0) - (salaryBase(b?.expectedSalary, salaryView) || 0);
        case 'match-score-desc':
          return (b?.matchScore || 0) - (a?.matchScore || 0);
        case 'custom':
          return a?.sortIndex - b?.sortIndex;
        default:
          return 0;
      }
    });

    return filtered;
    // exchangeRates, catalog: the salary filter converts with today's rates, and skills and
    // certificates go by their names in the catalog (applyCommonFilters reads both).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allBookmarkedCandidates, filters, pauseFilters, sortBy, salaryView, exchangeRates, catalog]);

  // Top up modal: null = closed, otherwise the note it shows.
  const [buyNotice, setBuyNotice] = useState(null);
  const showToast = (message) => {
    setToastMsg(message);
    clearTimeout(toastTimer?.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 2600);
  };

  const handleRemoveBookmark = async (candidateId) => {
    const candidate = allBookmarkedCandidates?.find(c => c?.id === candidateId);
    if (!candidate) return;
    if (!candidate.canRemove) {
      showToast(`This is ${candidate.bookmarkedBy || 'a teammate'}'s personal bookmark — only they can remove it.`);
      return;
    }

    setAllBookmarkedCandidates(prev => prev?.filter(c => c?.id !== candidateId));
    setSelectedCandidates(prev => prev?.filter(id => id !== candidateId));

    try {
      await removeBookmark(candidate.bookmarkId);
    } catch (err) {
      setAllBookmarkedCandidates(prev => [...prev, candidate]);
      showToast(err?.response?.data?.message || 'Could not remove bookmark — please try again.');
    }
  };

  // Step 1: clicking "Unlock" opens a confirmation modal instead of unlocking immediately
  const handleRequestUnlock = (candidateId) => {
    const candidate = allBookmarkedCandidates?.find(c => c?.id === candidateId);
    if (!candidate) return;
    if (lacksCredits(candidate.unlockCost ?? UNLOCK_COST)) showTooFewCredits();
    else setUnlockTarget(candidate);
  };

  // As on Search: the Top up modal opens and says why.
  const showTooFewCredits = () => setBuyNotice('Not enough Credits to unlock this profile. One unlock is 1 Credit.');

  // Step 2: actual unlock call, only runs after the user confirms in the modal.
  // Returns a promise so UnlockConfirmModal only shows its "unlocked" screen on success.
  const handleConfirmUnlock = async () => {
    if (!unlockTarget) return;
    // The window opened before the balance was known.
    if (!(await hasCredits(unlockTarget.unlockCost ?? UNLOCK_COST))) {
      setUnlockTarget(null);
      showTooFewCredits();
      throw new Error('Not enough Credits');
    }
    try {
      const unlock = await unlockCandidate(unlockTarget.id, unlockTarget.position, salaryView);
      const revealed = revealedToFrontend(unlock.cvSnapshot);
      setUnlockTarget((prev) => (prev ? { ...prev, ...revealed } : prev));
      setCreditBalance((c) => Math.max(0, c - unlockTarget.unlockCost));
      setAllBookmarkedCandidates((prev) => prev?.filter((c) => c?.id !== unlockTarget.id));
      setSelectedCandidates((prev) => prev?.filter((id) => id !== unlockTarget.id));
      showToast('Candidate unlocked and moved to Purchased Profiles');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not unlock this profile — please try again.');
      throw err;
    }
  };

  const updateCandidateNotes = (candidateId, update) => {
    setAllBookmarkedCandidates((prev) => prev.map((c) => (c?.id === candidateId ? { ...c, notes: update(c?.notes || []) } : c)));
  };

  // Add and edit wait for the saved note (it carries the id, author and time);
  // both return whether it worked so the card knows to clear its field.
  const handleAddNote = async (candidateId, text) => {
    const candidate = allBookmarkedCandidates?.find((c) => c?.id === candidateId);
    if (!candidate) return false;
    try {
      const note = await addBookmarkNote(candidate.bookmarkId, text);
      updateCandidateNotes(candidateId, (notes) => [...notes, note]);
      return true;
    } catch {
      showToast('Could not save note — please try again.');
      return false;
    }
  };

  const handleEditNote = async (candidateId, noteId, text) => {
    try {
      const note = await updateNote(noteId, text);
      updateCandidateNotes(candidateId, (notes) => notes.map((n) => (n?.id === noteId ? note : n)));
      return true;
    } catch {
      showToast('Could not save note — please try again.');
      return false;
    }
  };

  const handleDeleteNote = async (candidateId, noteId) => {
    const removed = allBookmarkedCandidates?.find((c) => c?.id === candidateId)?.notes?.find((n) => n?.id === noteId);
    if (!removed) return;
    updateCandidateNotes(candidateId, (notes) => notes.filter((n) => n?.id !== noteId));
    try {
      await deleteNote(noteId);
    } catch {
      updateCandidateNotes(candidateId, (notes) =>
        [...notes, removed].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
      );
      showToast('Could not delete note — please try again.');
    }
  };

  const handleCandidateSelect = (candidateId, checked) => {
    if (checked) {
      setSelectedCandidates(prev => [...prev, candidateId]);
    } else {
      setSelectedCandidates(prev => prev?.filter(id => id !== candidateId));
    }
  };

  const handleSelectAll = () => {
    setSelectedCandidates(filteredCandidates?.map(c => c?.id));
  };

  const handleClearSelection = () => {
    setSelectedCandidates([]);
  };

  // Returns { unlocked, failed }, and opens the "unlocked" modal with only the
  // ones that got unlocked (the backend unlocks best-effort - one candidate
  // running out of balance mid-batch doesn't roll back the ones already unlocked).
  const handleBulkUnlock = async (candidateIds) => {
    const totalCost = candidateIds?.length * UNLOCK_COST;
    if (!(await hasCredits(totalCost))) {
      showToast('Not enough Credits for all selected candidates.');
      return { unlocked: [], failed: candidateIds.map((candidateId) => ({ candidateId, reason: 'Insufficient balance' })) };
    }

    try {
      const result = await bulkUnlockBookmarks(candidateIds, salaryView);
      const unlockedIds = (result?.unlocked || []).map((u) => u.candidateId);
      const unlockedCount = unlockedIds.length;

      if (unlockedCount > 0) {
        setCreditBalance((c) => Math.max(0, c - unlockedCount * UNLOCK_COST));
        setAllBookmarkedCandidates((prev) => prev?.filter((c) => !unlockedIds.includes(c?.id)));
        setSelectedCandidates((prev) => prev?.filter((id) => !unlockedIds.includes(id)));
      }
      if (result?.failed?.length > 0) {
        showToast(`Unlocked ${formatNumber(unlockedCount)} of ${formatNumber(candidateIds.length)} candidates — some could not be unlocked.`);
      } else {
        showToast(`Unlocked ${formatNumber(unlockedCount)} candidate${unlockedCount === 1 ? '' : 's'} and moved to Purchased Profiles`);
      }

      // Real name/photo per candidate, straight from what was just unlocked
      // (not looked up from the still-anonymized local list).
      const unlocked = (result?.unlocked || []).map((u) => ({ id: u.candidateId, ...revealedToFrontend(u.cvSnapshot) }));
      if (unlocked.length > 0) setBulkUnlocked(unlocked);
      return { unlocked, failed: result?.failed || [] };
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not unlock these profiles — please try again.');
      return { unlocked: [], failed: candidateIds.map((candidateId) => ({ candidateId, reason: 'Request failed' })) };
    }
  };

  const handleBulkRemove = async (requestedIds) => {
    // Teammates' personal bookmarks are skipped — only whoever saved them can remove those.
    const selected = allBookmarkedCandidates?.filter((c) => requestedIds?.includes(c?.id));
    const removed = selected.filter((c) => c.canRemove);
    const skipped = selected.length - removed.length;
    const candidateIds = removed.map((c) => c.id);
    setSelectedCandidates([]);
    if (removed.length === 0) {
      showToast("Those are teammates' personal bookmarks — only they can remove them.");
      return;
    }
    setAllBookmarkedCandidates(prev => prev?.filter(c => !candidateIds?.includes(c?.id)));

    const results = await Promise.allSettled(removed.map((c) => removeBookmark(c.bookmarkId)));
    const failedCount = results.filter((r) => r.status === 'rejected').length;
    if (failedCount > 0) {
      const failedIds = removed
        .filter((_, i) => results[i].status === 'rejected')
        .map((c) => c.id);
      setAllBookmarkedCandidates((prev) => [...prev, ...removed.filter((c) => failedIds.includes(c.id))]);
      showToast(`Removed ${formatNumber(candidateIds.length - failedCount)} of ${formatNumber(candidateIds.length)} — some could not be removed.`);
    } else {
      showToast(
        `Removed ${formatNumber(candidateIds.length)} candidate${candidateIds?.length === 1 ? '' : 's'} from bookmarks` +
          (skipped > 0 ? ` · ${formatNumber(skipped)} of teammates' personal bookmarks skipped` : ''),
      );
    }
  };

  const handleToggleSelectionMode = () => {
    const turningOn = !selectionMode;
    setSelectionMode(turningOn);
    if (!turningOn) setSelectedCandidates([]);
  };

  // The Sort this member picked, kept with their own settings: Bookmarked opens on it next time.
  const rememberSort = (value) => {
    saveBookmarksSort(value).catch(() => {});
  };
  const handleSortChange = (value) => {
    setSortBy(value);
    rememberSort(value);
  };

  // ---------- REORDER (user, 2026-12-21) ----------
  // A mode of its own: the cards' buttons, the CV preview, Sort and the filters pause until Save
  // order or Cancel. The order is the company's, one list for the whole team (and what goes first
  // when the shared limit drops), so each filtered view is a window on it.

  // The filters that are on, for the question below: "Skills: React, TypeScript", …
  const describeFilters = () => {
    const lines = [];
    if (filters.savedBy.length > 0) {
      const names = filters.savedBy.map((id) => recruiterOptions.find((option) => option.value === id)?.label || 'a teammate');
      lines.push({ label: 'Saved by', values: names });
    }
    if (filters.search?.trim()) lines.push({ label: 'Search', values: [`“${filters.search.trim()}”`] });
    commonFields({ filters, onFiltersChange: () => {}, opts: filterOpts, idPrefix: 'bm-ask', salaryView }).forEach((field) => {
      if (field.chips?.length) lines.push({ label: field.label, values: field.chips.map((chip) => chip.label) });
    });
    if (filters.hasNotes) lines.push({ label: 'With notes', values: [] });
    return lines;
  };

  // Reorder: with filters on it asks first, the whole list or these. Only when there's a choice:
  // two or more cards shown and some filtered out (one card alone has nothing to trade places with).
  const handleStartReorder = () => {
    const lines = describeFilters();
    const shown = filteredCandidates.length;
    const total = allBookmarkedCandidates.length;
    if (lines.length > 0 && shown > 1 && shown < total) {
      // Which cards of the custom order are shown, for the little lists in the question.
      const shownIds = new Set(filteredCandidates.map((c) => c.id));
      const shownMap = [...allBookmarkedCandidates].sort((a, b) => a.sortIndex - b.sortIndex).map((c) => shownIds.has(c.id));
      setAskScope({ lines, shown, total, shownMap });
      return;
    }
    startReorder('all', lines.length > 0);
  };

  const startReorder = (scope, pausedFilters = false) => {
    setAskScope(null);
    const original = new Map(allBookmarkedCandidates.map((c) => [c.id, c.sortIndex]));
    // The custom order as it stands, numbered 0, 1, 2… (ties as the server listed them), so
    // every card has a place of its own to trade.
    const ranked = [...allBookmarkedCandidates].sort((a, b) => a.sortIndex - b.sortIndex);
    const place = new Map(ranked.map((c, index) => [c.id, index]));
    setAllBookmarkedCandidates((prev) => prev.map((c) => ({ ...c, sortIndex: place.get(c.id) ?? c.sortIndex })));
    setReorder({
      scope,
      original,
      prevSort: sortBy,
      moved: false,
      saving: false,
      count: scope === 'filtered' ? filteredCandidates.length : allBookmarkedCandidates.length,
      pausedFilters: scope === 'all' && pausedFilters,
    });
    setSelectionMode(false);
    setSelectedCandidates([]);
    setPreviewId(null);
    setSortBy('custom');
  };

  // A card dropped on another one's place. The cards on screen trade the places they hold in the
  // whole list among themselves; the ones filtered out keep theirs (A B C D E with B and D shown:
  // swapping them gives A D C B E).
  const handleMoveCandidate = (fromId, toId) => {
    if (!reorder || fromId === toId) return;
    const shown = filteredCandidates.map((c) => c.id);
    const from = shown.indexOf(fromId);
    const to = shown.indexOf(toId);
    if (from < 0 || to < 0) return;
    const next = [...shown];
    next.splice(to, 0, next.splice(from, 1)[0]);
    setAllBookmarkedCandidates((prev) => {
      const byId = new Map(prev.map((c) => [c.id, c]));
      const places = shown.map((id) => byId.get(id).sortIndex).sort((a, b) => a - b);
      const newPlace = new Map(next.map((id, index) => [id, places[index]]));
      return prev.map((c) => (newPlace.has(c.id) ? { ...c, sortIndex: newPlace.get(c.id) } : c));
    });
    setReorder((r) => r && { ...r, moved: true });
  };

  // Cancel (or Escape): the order as it was, and the Sort from before.
  const handleCancelReorder = () => {
    if (!reorder || reorder.saving) return;
    const { original, prevSort } = reorder;
    setAllBookmarkedCandidates((prev) => prev.map((c) => (original.has(c.id) ? { ...c, sortIndex: original.get(c.id) } : c)));
    setSortBy(prevSort);
    setReorder(null);
  };

  // Save order sends only the bookmarks whose place changed, so a teammate reordering other cards
  // at the same time keeps theirs. If it fails, the mode stays open with the new order.
  const handleSaveOrder = async () => {
    if (!reorder?.moved || reorder.saving) return;
    const items = allBookmarkedCandidates
      .filter((c) => c.sortIndex !== reorder.original.get(c.id))
      .map((c) => ({ id: c.bookmarkId, position: c.sortIndex }));
    setReorder((r) => r && { ...r, saving: true });
    try {
      if (items.length > 0) await reorderBookmarks(items);
      setReorder(null);
      // Custom order stays, and Bookmarked opens on it for them next time.
      rememberSort('custom');
      showToast('Order saved');
    } catch {
      setReorder((r) => r && { ...r, saving: false });
      showToast('Could not save the order — please try again.');
    }
  };

  // Escape cancels the reordering, unless it's cancelling a card's drag.
  useEffect(() => {
    if (!reorderMode) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || draggingRef.current) return;
      handleCancelReorder();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const reorderHint = !reorder
    ? null
    : reorder.scope === 'filtered'
      ? `Drag the cards into the order you want, then click Save order. Only these ${reorder.count} move: they trade places among themselves, and the other cards keep theirs.`
      : `Drag the cards into the order you want, then click Save order.${reorder.pausedFilters ? ' Filters are paused while you reorder.' : ''}`;

  const handleSearchCandidates = () => {
    navigate('/candidate-search-dashboard');
  };

  const handleFiltersChange = (newFilters) => {
    setFilters(newFilters);
  };

  // Opens the CV and counts a view in the candidate's "Your reach".
  const handlePreviewCandidate = (candidateId) => {
    setPreviewId(candidateId);
    recordCvView(candidateId);
  };

  const handleClosePreview = () => {
    setPreviewId(null);
  };

  // Clears every filter. Saved by sits beside Sort, outside the filters, so it stays as picked
  // (like Sort); the salary currency is part of the salary view and stays too.
  const handleClearFilters = () => {
    setFilters((prev) => ({ ...EMPTY_FILTERS, savedBy: prev.savedBy }));
  };

  // "Remove some" on a full list: straight into select mode (an unsaved order is dropped).
  const handleRemoveSome = () => {
    handleCancelReorder();
    setSelectionMode(true);
  };

  const sharedCount = allBookmarkedCandidates?.filter((c) => c?.pocket !== 'PERSONAL')?.length;

  // CV open beside the cards (as on Search and Purchased): the filters in a
  // column on the left, the search, results bar and cards (440px) beside it.
  const isCompact = previewId !== null && isPushWide;

  const results = (
    <>
      <BookmarkedResultsBar
        shown={filteredCandidates?.length}
        total={allBookmarkedCandidates?.length}
        sortBy={sortBy}
        onSortChange={handleSortChange}
        reorderMode={reorderMode}
        canSaveOrder={!!reorder?.moved}
        savingOrder={!!reorder?.saving}
        reorderHint={reorderHint}
        onStartReorder={handleStartReorder}
        onCancelReorder={handleCancelReorder}
        onSaveOrder={handleSaveOrder}
        selectionMode={selectionMode}
        onToggleSelectionMode={handleToggleSelectionMode}
        recruiters={recruiterOptions}
        savedBy={filters.savedBy}
        onSavedByChange={(savedBy) => setFilters((prev) => ({ ...prev, savedBy }))}
        // Phones: the bar's two compact rows, as beside an open CV.
        compact={isCompact || !roomyBar}
      />

      {/* What to do with the selected ones, once there are some */}
      <BulkActionsToolbar
        selectedCandidates={selectedCandidates}
        allCandidates={filteredCandidates}
        onSelectAll={handleSelectAll}
        onClearSelection={handleClearSelection}
        onBulkUnlock={handleBulkUnlock}
        onBulkRemove={handleBulkRemove}
        creditBalance={creditBalance}
      />

      {/* Candidates Grid */}
      <ContentSwap id={filteredCandidates?.length > 0 ? `${salaryView.basis}|${salaryView.period}|${sortBy}` : 'none'}>
        {filteredCandidates?.length > 0 ? (
          <BookmarkedCandidatesGrid
            candidates={filteredCandidates}
            selectedCandidates={selectedCandidates}
            onCandidateSelect={handleCandidateSelect}
            onRemoveBookmark={handleRemoveBookmark}
            onUnlockProfile={handleRequestUnlock}
            onAddNote={handleAddNote}
            onEditNote={handleEditNote}
            onDeleteNote={handleDeleteNote}
            onPreviewCandidate={handlePreviewCandidate}
            activePreviewId={previewId}
            selectionMode={selectionMode}
            reorderMode={reorderMode}
            onMoveCandidate={handleMoveCandidate}
            onDragStart={() => {
              draggingRef.current = true;
            }}
            onDropped={() => {
              draggingRef.current = false;
            }}
          />
        ) : (
          <div className={styles.noResults}>
            <Icon name="Search" size={48} />
            <h3>No results</h3>
            <p>Try different filters or search for new candidates.</p>
            <button className={styles.btnGhost} onClick={handleClearFilters}>
              <Icon name="RotateCcw" size={16} />Clear filters
            </button>
          </div>
        )}
      </ContentSwap>
    </>
  );

  return (
    <div className={`${styles.page} ${previewId !== null ? styles.previewOpen : ''}`}>
      <main className={cn(shell.wide, isCompact && cf.cvMain)}>
        {/* Beside an open CV the page is laid out another way: one melts into the other while the CV slides in. */}
        <ContentSwap id={loading ? 'loading' : !loadError && allBookmarkedCandidates?.length === 0 ? 'empty' : isCompact} wide>
          {/* Title, the slots strip and Search candidates (just the title beside an open CV) */}
          {isCompact ? (
            <header className={cf.cvTitle}>
              <h1>Bookmarked candidates</h1>
            </header>
          ) : (
            <BookmarkedCandidatesHeader
              loading={loading}
              // No slot counts until the list is in (it said 0/10 while loading or after a failed load).
              slots={loading || loadError ? null : {
                used: sharedCount,
                limit: bookmarkLimit,
                personalUsed: allBookmarkedCandidates?.filter((c) => c?.pocket === 'PERSONAL' && c?.canRemove)?.length,
                personalLimit,
                overflowDeadline
              }}
              onSearchCandidates={handleSearchCandidates}
              onRemoveSome={handleRemoveSome}
            />
          )}

          {loading ? (
            <CandidatesPageSkeleton kind="bookmarked" label="Loading bookmarked candidates…" gridClassName={styles.cgrid} />
          ) : loadError ? (
            <div className={styles.noResults} role="alert">
              <Icon name="CloudOff" size={48} />
              <h3>Couldn’t load your bookmarks</h3>
              <p>Check your connection and try again.</p>
              <button className={styles.btnGhost} onClick={loadBookmarks}>
                <Icon name="RotateCcw" size={16} />Try again
              </button>
            </div>
          ) : allBookmarkedCandidates?.length === 0 ? (
            <EmptyBookmarksState onSearchCandidates={handleSearchCandidates} />
          ) : isCompact ? (
            <div className={cf.cvLayout}>
              <CvSide>
                <BookmarkedFilterSidebar
                  filters={filters}
                  onFiltersChange={handleFiltersChange}
                  opts={filterOpts}
                />
              </CvSide>
              <div className={cf.cvResults}>
                <ListSearch
                  id="bm-search"
                  label="Search bookmarked candidates"
                  placeholder="Search by position, skills, location…"
                  className={cf.cvSearch}
                  value={filters.search}
                  onChange={(value) => setFilters((prev) => ({ ...prev, search: value }))}
                />
                {results}
              </div>
            </div>
          ) : (
            <>
              {/* Paused (the whole list) or locked (the filtered cards) while reordering. */}
              <div className={cn(styles.filters, reorderMode && styles.filtersLocked)} inert={reorderMode || undefined}>
                <BookmarkedCandidatesFilters
                  filters={filters}
                  onFiltersChange={handleFiltersChange}
                  onClearFilters={handleClearFilters}
                  opts={filterOpts}
                />
              </div>
              {results}
            </>
          )}
        </ContentSwap>
      </main>

      {buyNotice !== null && (
        <BuyCreditsModal
          notice={buyNotice}
          onClose={() => setBuyNotice(null)}
          onPurchased={({ credited }) => {
            showToast(credited ? 'Credits added to your balance!' : 'Payment confirmed — Credits are on their way.');
          }}
        />
      )}

      <Toast message={toastMsg} />

      {/* Anonymous CV preview drawer, on the right. From CV_PUSH_BREAKPOINT it
          pushes the page aside (the filters and cards beside it, as on Search
          and Purchased); below that it overlays. It gets every bookmark, not
          just the filtered ones, so filtering beside an open CV keeps it open. */}
      <CandidatePreviewDrawer
        candidates={allBookmarkedCandidates}
        activeId={previewId}
        onClose={handleClosePreview}
        showBookmark={false}
        onUnlock={handleRequestUnlock}
        unlockCost={allBookmarkedCandidates?.find((c) => c?.id === previewId)?.unlockCost || UNLOCK_COST}
        pushBreakpoint={CV_PUSH_BREAKPOINT}
      />

      {/* Unlock confirmation modal */}
      {unlockTarget && (
        <UnlockConfirmModal
          candidate={unlockTarget}
          creditCost={unlockTarget?.unlockCost}
          onConfirm={handleConfirmUnlock}
          onClose={() => setUnlockTarget(null)}
        />
      )}

      {bulkUnlocked && <BulkUnlockedModal candidates={bulkUnlocked} onClose={() => setBulkUnlocked(null)} />}

      {/* Reorder with filters on: the whole list (filters paused) or just these (the rest keep their places). */}
      {askScope && (
        <ReorderScopeModal
          shown={askScope.shown}
          total={askScope.total}
          lines={askScope.lines}
          shownMap={askScope.shownMap}
          onPick={(scope) => startReorder(scope, true)}
          onClose={() => setAskScope(null)}
        />
      )}
    </div>
  );
};

export default BookmarkedCandidatesPage;
