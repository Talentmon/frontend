import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import AppLayout from 'components/ui/AppLayout';
import { scrollPageToTop } from 'components/ui/appScroll';
import { useCatalog } from 'utils/catalog';
import ContentSwap from 'components/ui/ContentSwap';
import LiveList from 'components/ui/LiveList';
import Skeleton, { Bone, BoneLines } from 'components/ui/Skeleton';
import { SortableList } from 'components/ui/Sortable';
import useSlidingThumb from 'hooks/useSlidingThumb';
import { I } from './icons';
import { createEmptyState, createId, nounPlural, schemaOf } from './data';
import CvLoading from '../cv/CvLoading';
import { loadProfile, saveProfile } from '../profileStore';
import {
  candidateToBasics,
  customSectionToFrontend,
  DEDICATED_LIST_RESOURCES,
  getMyCandidate,
  isCustomBackedSection,
  pinTopSections,
  preferencesIsComplete,
  removeCandidatePhoto,
  sectionLayoutFrom,
  sectionsFromBackend,
  syncCandidateCustomSections,
  syncCandidateLinks,
  updateMyCandidate,
  updateMyCandidatePreferences,
  uploadCandidatePhoto,
} from '../candidateApi';
import { useCurrentUser } from '../../../../lib/CurrentUserContext';
import { useMyCandidateProfile } from '../../../../hooks/useMyCandidateProfile';
import BasicsSection from './BasicsSection';
import TextSection from './TextSection';
import PrefsSection from './PrefsSection';
import ListSection from './ListSection';
import { Grip, SectionsFoldedContext } from './SectionShell';
import AddContentModal from './AddContentModal';
import UnsavedChangesDialog from './UnsavedChangesDialog';
import { describeChanges } from './unsavedChanges';
import ToastHost from './ToastHost';
import CvPreview from './CvPreview';
import SideScrollbar from './SideScrollbar';
import './styles.scss';

const SUMMARY_MIN_LENGTH = 200;
// How long a toast (… removed  Undo) stays.
const TOAST_MS = 10000;
// "… restored" after an Undo: only says it's back, nothing to click, so it goes sooner.
const RESTORED_MS = 4000;
// The Undo toast's and the "restored" toast's timers (toastTimers), beside the other toasts' ids.
const UNDO_TOAST = 'undo';
const RESTORED_TOAST = 'restored';
// The live preview is My CV at this size, the text too. Its column (styles.scss, .edit-grid) is as wide: 794 × 0.9.
const PREVIEW_SCALE = 0.9;
const REQUIRED_BASICS_FIELDS = ['name', 'role', 'location', 'country', 'phone'];

/** Every section but the work preferences and the summary moves (those two stay on top: pinTopSections). */
const isMovableSection = (sec) => sec.type !== 'preferences' && sec.type !== 'summary';

/**
 * What the backend holds of the CV, in the editor's shape. Save compares the editor with it:
 * an entry only the editor has gets created, one only the backend has gets deleted.
 */
const savedCopyOf = (candidate) => ({
  links: candidateToBasics(candidate).links,
  customSections: (candidate.customSections || []).map(customSectionToFrontend),
  lists: Object.fromEntries(
    DEDICATED_LIST_RESOURCES.map(({ type, candidateField, toFrontend }) => [type, (candidate[candidateField] || []).map(toFrontend)]),
  ),
});

const CandidateProfileEdit = () => {
  useCatalog(); // the skill, industry and certificate lists: here, so they are in before the first field is opened
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const { candidate, loading: candidateLoading, error: candidateError, refetch: refetchCandidate } = useMyCandidateProfile();
  const [localCopy] = useState(() => loadProfile(user?.id));
  // Blank until the backend answers (never the sample profile, which Save would have stored as real).
  const [state, setState] = useState(() => {
    const local = localCopy || createEmptyState();
    return { ...local, sections: pinTopSections(local.sections || []) };
  });
  // This browser's copy draws the editor at once; without one, grey shapes stand for the CV meanwhile.
  const [cvIn, setCvIn] = useState(!!localCopy);
  const loadFailed = !cvIn && !!candidateError;
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  // savedCopyOf the CV as it loaded. Null again after a save that broke off halfway (part of it
  // may be on the backend already): the next save reads the backend first, so nothing is created twice.
  const savedRef = useRef(null);
  const [openIds, setOpenIds] = useState({});
  const [editingId, setEditingIdRaw] = useState(null);
  // An entry just added, while its form is still open: Cancel takes it away again.
  const [freshEntryId, setFreshEntryId] = useState(null);
  const setEditingId = (id) => {
    setEditingIdRaw(id);
    setFreshEntryId((fresh) => (fresh && fresh === id ? fresh : null));
  };
  const openFreshEntry = (id) => {
    setEditingIdRaw(id);
    setFreshEntryId(id);
  };
  // Done on a new entry: it becomes a row with its form still open (no jump from the "New …"
  // box), and a couple of frames later that form slides shut like any other.
  const finishFreshEntry = (id) => {
    setFreshEntryId(null);
    requestAnimationFrame(() => requestAnimationFrame(() => setEditingIdRaw((current) => (current === id ? null : current))));
  };
  const [renamingId, setRenamingId] = useState(null);
  // Back to profile with unsaved changes: what they are, while the dialog asks Save / Discard /
  // Keep editing (LEAVING below).
  const [leaveChanges, setLeaveChanges] = useState(null);
  const [previewMode, setPreviewMode] = useState('self');
  const [modalOpen, setModalOpen] = useState(false);
  const [savedMode, setSavedMode] = useState(false);
  const [mobilePane, setMobilePane] = useState('edit');
  const paneRef = useSlidingThumb(!savedMode && mobilePane);
  const cvScrollRef = useRef(null);
  const [dirty, setDirty] = useState(false);
  const [toasts, setToasts] = useState([]);
  // What Undo can bring back, newest last: { id, name, noun, sub, restore } (the UNDO section below).
  const [undoItems, setUndoItems] = useState([]);
  // What the last Undo brought back, for the "… restored" toast: { id, name, nouns }.
  const [restored, setRestored] = useState(null);
  // A section is being dragged: they all show only their headers (SectionsFoldedContext).
  const [sectionsFolded, setSectionsFolded] = useState(false);

  const toastTimers = useRef({});
  const isFirstRender = useRef(true);
  // The CV as last loaded or saved: the leave dialog lists what differs from it (describeChanges).
  const savedStateRef = useRef(null);

  // The CV from the backend once loaded (and again after each save) — does NOT mark `dirty`
  // (this is a load, not a user edit).
  useEffect(() => {
    if (!candidate) return;
    savedRef.current = savedCopyOf(candidate);
    const basics = candidateToBasics(candidate, user?.email);

    // The sections as saved (which ones, their order, names and icons), with the backend's
    // entries; what the backend doesn't have is shown empty, not kept from an earlier local copy.
    setState((prev) => ({
      ...prev,
      basics: { ...prev.basics, ...basics, photo: prev.basics.photo || basics.photo },
      sections: sectionsFromBackend(candidate, prev.sections),
    }));
    setCvIn(true);
  }, [candidate, user?.email]);

  // `markDirty: false`: a change the backend has already (the photo, uploaded or removed at once).
  const updateState = (mutator, { markDirty = true } = {}) => {
    setState((prev) => {
      const next = structuredClone(prev);
      mutator(next);
      return next;
    });
    if (markDirty) setDirty(true);
  };

  // The copy kept in this browser (profileStore, which My CV draws first) holds the CV only as
  // it's saved: the backend's once it loads, the editor's after Save. Changes not saved yet never
  // get there, so leaving without Save leaves nothing of them behind (user 2026-12-21). An effect,
  // not inside updateState's updater (which React/StrictMode may run more than once).
  useEffect(() => {
    if (!dirty) savedStateRef.current = state;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (!dirty) saveProfile(user?.id, state);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the user stays the same
  }, [state, dirty]);

  // ---------- TOASTS ----------
  // Each toast stays 10 s (user 2026-12-21: time to see a wrong trash click and Undo it), and
  // none goes while the pointer is on one: they wait, then finish the time they had left.
  // toastTimers: { [id]: { timer, endsAt, left, onEnd } }; hoverRef: the pointer is on a toast.
  const hoverRef = useRef(false);
  const clearToastTimer = (tid) => {
    clearTimeout(toastTimers.current[tid]?.timer);
    delete toastTimers.current[tid];
  };
  const startToastTimer = (tid, ms, onEnd) => {
    clearTimeout(toastTimers.current[tid]?.timer);
    const t = { timer: null, endsAt: 0, left: ms, onEnd };
    if (!hoverRef.current) {
      t.timer = setTimeout(() => {
        delete toastTimers.current[tid];
        onEnd();
      }, ms);
      t.endsAt = Date.now() + ms;
    }
    toastTimers.current[tid] = t;
  };
  const pauseToasts = () => {
    hoverRef.current = true;
    Object.values(toastTimers.current).forEach((t) => {
      if (!t.timer) return;
      clearTimeout(t.timer);
      t.timer = null;
      t.left = Math.max(t.endsAt - Date.now(), 0);
    });
  };
  const resumeToasts = () => {
    hoverRef.current = false;
    Object.entries(toastTimers.current).forEach(([tid, t]) => {
      if (!t.timer) startToastTimer(tid, t.left, t.onEnd);
    });
  };
  useEffect(
    () => () => Object.values(toastTimers.current).forEach((t) => clearTimeout(t.timer)),
    [],
  );
  const removeToast = (tid) => {
    clearToastTimer(tid);
    setToasts((arr) => arr.filter((t) => t.id !== tid));
  };
  // What went wrong (ToastHost's red ones): `actionLabel` / `onAction` for a button such as Try again.
  const pushToast = (msg, actionLabel, onAction) => {
    const tid = createId();
    setToasts((arr) => [...arr, { id: tid, msg, actionLabel, onAction }]);
    startToastTimer(tid, TOAST_MS, () => removeToast(tid));
  };
  // Its button or its ×: the toast went from under the pointer without a mouseleave, so the others go on.
  const dismissToast = (tid) => {
    removeToast(tid);
    resumeToasts();
  };
  const handleToastAction = (tid) => {
    const t = toasts.find((x) => x.id === tid);
    dismissToast(tid);
    t?.onAction?.();
  };

  // ---------- UNDO ----------
  // Every delete (a section or an entry) goes on one list under one toast, newest last (user
  // 2026-12-21): Undo brings back the newest, Undo all every one, newest first, so each goes back
  // where it was. A delete or an Undo gives the toast its 10 s again; when they're up, on Save or
  // on its ×, the list is dropped and the deletes stand. Once nothing is left to undo, a short
  // "… restored" toast takes its place (2026-12-23 CandUndoToast2 design).
  // An item: { name, noun, sub } for the toast (ToastHost); `restore(openForm)` puts it back, and
  // an entry also opens its form.
  const clearRestored = () => {
    clearToastTimer(RESTORED_TOAST);
    setRestored(null);
  };
  const showRestored = (items) => {
    setRestored({ id: createId(), name: items[items.length - 1].name, nouns: items.map((it) => it.noun) });
    startToastTimer(RESTORED_TOAST, RESTORED_MS, clearRestored);
  };
  const dropUndo = () => {
    clearToastTimer(UNDO_TOAST);
    setUndoItems([]);
  };
  const pushUndo = (item, restore) => {
    clearRestored();
    setUndoItems((list) => [...list, { id: createId(), ...item, restore }]);
    startToastTimer(UNDO_TOAST, TOAST_MS, dropUndo);
  };
  const undoLast = () => {
    const last = undoItems[undoItems.length - 1];
    if (!last) return;
    const rest = undoItems.slice(0, -1);
    setUndoItems(rest);
    if (rest.length) {
      startToastTimer(UNDO_TOAST, TOAST_MS, dropUndo);
    } else {
      clearToastTimer(UNDO_TOAST);
      showRestored([last]);
      // The toast went from under the pointer without a mouseleave: the others go on.
      resumeToasts();
    }
    last.restore(true);
  };
  const undoAll = () => {
    const all = undoItems;
    dropUndo();
    showRestored(all);
    resumeToasts();
    for (let i = all.length - 1; i >= 0; i -= 1) all[i].restore(false);
  };
  const dismissUndo = () => {
    dropUndo();
    resumeToasts();
  };
  const dismissRestored = () => {
    clearRestored();
    resumeToasts();
  };

  // ---------- SECTION OPS ----------
  const toggleSectionOpen = (key) => setOpenIds((o) => ({ ...o, [key]: !o[key] }));
  const startRenameSection = (key) => {
    setRenamingId(key);
    setOpenIds((o) => ({ ...o, [key]: true }));
  };
  const commitRenameSection = (key, value) => {
    if (value != null) {
      updateState((draft) => {
        draft.sections.find((s) => s.id === key).title = value;
      });
    }
    setRenamingId(null);
  };

  // Deleting asks first (the section menu); Undo still brings it back.
  const deleteSection = (sectionId) => {
    const secNow = state.sections.find((s) => s.id === sectionId);
    const removedIndex = state.sections.indexOf(secNow);
    updateState((draft) => {
      draft.sections.splice(draft.sections.findIndex((s) => s.id === sectionId), 1);
    });
    if (renamingId === sectionId) setRenamingId(null);
    const n = secNow.entries?.length || 0;
    const sub = n ? `Section and its ${n} ${nounPlural(schemaOf(secNow).noun, n)}` : 'Whole section';
    pushUndo({ name: secNow.title, noun: 'section', sub }, () => {
      updateState((draft) => {
        draft.sections.splice(Math.min(removedIndex, draft.sections.length), 0, secNow);
        draft.sections = pinTopSections(draft.sections);
      });
    });
  };
  // Hidden from the CV: the preview leaves it out at once; companies and Search once it's saved.
  const toggleSectionHidden = (sectionId) => {
    updateState((draft) => {
      const sec = draft.sections.find((s) => s.id === sectionId);
      if (sec.hidden) delete sec.hidden;
      else sec.hidden = true;
    });
  };

  const reorderSections = (fromId, toId, after) => {
    updateState((draft) => {
      const arr = draft.sections;
      const from = arr.findIndex((s) => s.id === fromId);
      if (from < 0) return;
      const item = arr.splice(from, 1)[0];
      let to = arr.findIndex((s) => s.id === toId);
      if (to < 0) to = arr.length;
      arr.splice(after ? to + 1 : to, 0, item);
      draft.sections = pinTopSections(arr);
    });
  };
  // One place up or down among the sections that move (Move up / Move down, or the grip's arrow keys).
  const moveSection = (id, dir) => {
    updateState((draft) => {
      const fixed = draft.sections.filter((s) => !isMovableSection(s));
      const movable = draft.sections.filter(isMovableSection);
      const i = movable.findIndex((s) => s.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= movable.length) return;
      movable.splice(j, 0, movable.splice(i, 1)[0]);
      draft.sections = pinTopSections([...fixed, ...movable]);
    });
  };

  const addSection = (item) => {
    // One of each section, only Custom repeats. The Add section modal already fades the used
    // ones and won't let them be clicked; this keeps any other caller from adding a second one.
    if (item.type !== 'custom' && state.sections.some((s) => s.type === item.type)) return;
    const sectionId = createId();
    const sec = { id: sectionId, type: item.type, kind: item.kind, icon: item.icon, title: item.title };
    if (item.kind === 'text') sec.text = '';
    else sec.entries = [];
    if (item.kind === 'list') sec.schema = item.schema || 'generic';
    if (item.type === 'custom') {
      sec.title = 'Custom';
      sec.kind = 'list';
      sec.schema = 'generic';
      sec.entries = [];
    }
    let blankEntry = null;
    if (sec.kind !== 'text' && sec.kind !== 'prefs') {
      blankEntry = schemaOf(sec).blank();
      sec.entries.push(blankEntry);
    }
    updateState((draft) => {
      draft.sections = pinTopSections([...draft.sections, sec]);
    });
    setOpenIds((o) => ({ ...o, [sectionId]: true }));
    if (blankEntry) openFreshEntry(blankEntry.id);
    if (item.type === 'custom') setRenamingId(sectionId);
    setModalOpen(false);
  };

  // Converts entries between the two local entry shapes instead of dropping
  // them — the backend has no third "skill-style" kind for custom sections
  // (only TEXT/LIST), so this toggle is purely local, and a reload always
  // brings the section back as Standard/LIST. Preserving entries here means
  // re-toggling after a reload can't silently delete already-saved data.
  const setSectionKind = (sectionId, kind) => {
    updateState((draft) => {
      const sec = draft.sections.find((s) => s.id === sectionId);
      if (sec.kind === kind) return;
      sec.kind = kind;
      if (kind === 'skill') {
        delete sec.schema;
        sec.entries = (sec.entries || []).map((e) => ({ id: e.id, name: e.name || e.title || '', visible: e.visible !== false }));
      } else {
        sec.schema = 'generic';
        sec.entries = (sec.entries || []).map((e) => ({
          id: e.id,
          title: e.title || e.name || '',
          subtitle: e.subtitle || '',
          start: e.start || '',
          end: e.end || '',
          location: e.location || '',
          desc: e.desc || '',
          tags: e.tags || [],
          visible: e.visible !== false,
        }));
      }
    });
    setEditingId(null);
  };

  const setSectionText = (sectionId, html) => {
    updateState((draft) => {
      draft.sections.find((s) => s.id === sectionId).text = html;
    });
  };
  const setPrefsField = (sectionId, key, value) => {
    updateState((draft) => {
      draft.sections.find((s) => s.id === sectionId).data[key] = value;
    });
  };

  // ---------- ENTRY OPS ----------
  const addEntry = (sectionId) => {
    const secNow = state.sections.find((s) => s.id === sectionId);
    const blank = schemaOf(secNow).blank();
    updateState((draft) => {
      draft.sections.find((s) => s.id === sectionId).entries.push(blank);
    });
    openFreshEntry(blank.id);
  };
  // Cancel in an entry's form: the entry as it was when the form opened; one just added goes away.
  const cancelEntry = (sectionId, entryId, snapshot) => {
    const current = state.sections.find((s) => s.id === sectionId)?.entries.find((e) => e.id === entryId);
    const isFresh = entryId === freshEntryId;
    if (current && (isFresh || JSON.stringify(current) !== JSON.stringify(snapshot))) {
      updateState((draft) => {
        const entries = draft.sections.find((s) => s.id === sectionId).entries;
        const i = entries.findIndex((e) => e.id === entryId);
        if (i < 0) return;
        if (isFresh) entries.splice(i, 1);
        else entries[i] = snapshot;
      });
    }
    setEditingId(null);
  };
  const updateEntryField = (sectionId, entryId, fn) => {
    updateState((draft) => {
      const entry = draft.sections.find((s) => s.id === sectionId).entries.find((e) => e.id === entryId);
      fn(entry);
    });
  };
  const toggleEntryVisible = (sectionId, entryId) => {
    updateState((draft) => {
      const entry = draft.sections.find((s) => s.id === sectionId).entries.find((e) => e.id === entryId);
      entry.visible = !entry.visible;
    });
  };
  const deleteEntry = (sectionId, entry) => {
    const secNow = state.sections.find((s) => s.id === sectionId);
    const removedIndex = secNow.entries.indexOf(entry);
    updateState((draft) => {
      const sec = draft.sections.find((s) => s.id === sectionId);
      const i = sec.entries.findIndex((e) => e.id === entry.id);
      if (i >= 0) sec.entries.splice(i, 1);
    });
    if (editingId === entry.id) setEditingId(null);
    const schema = schemaOf(secNow);
    const name = (schema.summary(entry).title || schema.noun).replace(/<[^>]+>/g, '');
    pushUndo({ name, noun: schema.noun, sub: `From ${secNow.title}` }, (openForm) => {
      updateState((draft) => {
        const sec = draft.sections.find((s) => s.id === sectionId);
        // Undo goes newest first, so a section deleted after it is back already; just in case it isn't.
        if (!sec) return;
        sec.entries.splice(Math.min(removedIndex, sec.entries.length), 0, entry);
      });
      setOpenIds((o) => ({ ...o, [sectionId]: true }));
      if (openForm) setEditingId(entry.id);
    });
  };
  const reorderEntries = (sectionId, fromId, toId, after) => {
    updateState((draft) => {
      const arr = draft.sections.find((s) => s.id === sectionId).entries;
      const from = arr.findIndex((e) => e.id === fromId);
      if (from < 0) return;
      const item = arr.splice(from, 1)[0];
      let to = arr.findIndex((e) => e.id === toId);
      if (to < 0) to = arr.length;
      arr.splice(after ? to + 1 : to, 0, item);
    });
  };
  const moveEntry = (sectionId, entryId, dir) => {
    updateState((draft) => {
      const arr = draft.sections.find((s) => s.id === sectionId).entries;
      const i = arr.findIndex((e) => e.id === entryId);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= arr.length) return;
      arr.splice(j, 0, arr.splice(i, 1)[0]);
    });
  };

  // ---------- BASICS OPS ----------
  const setBasicsField = (key, value) =>
    updateState((draft) => {
      draft.basics[key] = value;
    });
  const setBasicsPhoto = async (file) => {
    const preview = new FileReader();
    // The photo goes to the backend at once (not on Save): not an unsaved change.
    preview.onload = () => {
      updateState(
        (draft) => {
          draft.basics.photo = preview.result;
        },
        { markDirty: false },
      );
    };
    preview.readAsDataURL(file);

    setPhotoBusy(true);
    try {
      const url = await uploadCandidatePhoto(file);
      updateState(
        (draft) => {
          draft.basics.photoUrl = url;
          draft.basics.photo = draft.basics.photoHidden ? null : url;
        },
        { markDirty: false },
      );
    } catch (err) {
      pushToast(err?.response?.data?.message || err?.message || 'Could not upload photo — please try again.');
      updateState(
        (draft) => {
          draft.basics.photo = draft.basics.photoUrl || null;
        },
        { markDirty: false },
      );
    } finally {
      setPhotoBusy(false);
    }
  };
  const removeBasicsPhoto = async () => {
    setPhotoBusy(true);
    try {
      await removeCandidatePhoto();
      updateState(
        (draft) => {
          draft.basics.photo = null;
          draft.basics.photoUrl = null;
        },
        { markDirty: false },
      );
    } catch (err) {
      pushToast(err?.response?.data?.message || 'Could not remove photo — please try again.');
    } finally {
      setPhotoBusy(false);
    }
  };
  const changeLink = (linkId, field, value) =>
    updateState((draft) => {
      draft.basics.links.find((l) => l.id === linkId)[field] = value;
    });
  const addLink = () =>
    updateState((draft) => {
      draft.basics.links.push({ id: createId(), label: '', url: '' });
    });
  const removeLink = (linkId) =>
    updateState((draft) => {
      draft.basics.links = draft.basics.links.filter((l) => l.id !== linkId);
    });

  // ---------- SAVE ----------
  // Saves the CV; true once it's on the backend. If it can't, a toast says why (and a required
  // field that's empty gets its section opened).
  const saveCv = async () => {
    // The CV didn't load from the backend: the editor shows the copy kept in this browser, which
    // may be out of date. Saving it could undo changes made elsewhere, so the CV has to load first.
    if (!candidate) {
      pushToast("Your CV didn't load, so it can't be saved yet.", 'Try again', () =>
        refetchCandidate().catch(() => pushToast("Your CV still didn't load. Check your connection and try again.")),
      );
      return false;
    }
    const hasEmptyBasics = REQUIRED_BASICS_FIELDS.some((key) => !String(state.basics[key] || '').trim());
    if (hasEmptyBasics) {
      setOpenIds((o) => ({ ...o, basics: true }));
      pushToast('Fill in all required fields in the "Basics" section.');
      return false;
    }
    // A hidden summary isn't on the CV, so its length doesn't matter.
    const summarySec = state.sections.find((s) => s.type === 'summary' && !s.hidden);
    if (summarySec) {
      const plain = (summarySec.text || '').replace(/<[^>]*>/g, '').trim();
      if (plain.length < SUMMARY_MIN_LENGTH) {
        setOpenIds((o) => ({ ...o, [summarySec.id]: true }));
        pushToast(`Summary must be at least ${SUMMARY_MIN_LENGTH} characters (currently ${plain.length}).`);
        return false;
      }
    }

    setSaving(true);
    try {
      const saved = savedRef.current || savedCopyOf(await getMyCandidate());
      await updateMyCandidate({
        name: state.basics.name,
        roleTitle: state.basics.role,
        location: state.basics.location,
        country: state.basics.country || '',
        phoneCode: state.basics.phoneCode,
        phone: state.basics.phone,
        linkedin: state.basics.linkedin,
        photoHidden: !!state.basics.photoHidden,
      });
      const resolvedLinks = await syncCandidateLinks(saved.links, state.basics.links);

      const resolvedByType = {};
      for (const { type, sync } of DEDICATED_LIST_RESOURCES) {
        const sec = state.sections.find((s) => s.type === type);
        // A section taken out of the CV takes its entries with it: companies and Search no longer see them.
        resolvedByType[type] = await sync(saved.lists[type] || [], sec ? sec.entries : []);
      }

      const customSections = state.sections.filter(isCustomBackedSection);
      const resolvedCustomSections = await syncCandidateCustomSections(saved.customSections, customSections);

      const prefsSec = state.sections.find((s) => s.type === 'preferences');
      if (prefsSec && preferencesIsComplete(prefsSec.data)) {
        await updateMyCandidatePreferences(prefsSec.data);
      }

      // Each section with what the backend now holds (a new custom section has its id from there).
      const withSaved = (sections) => {
        let ci = 0;
        return sections.map((sec) => {
          if (resolvedByType[sec.type]) return { ...sec, entries: resolvedByType[sec.type] };
          if (isCustomBackedSection(sec)) {
            const saved = resolvedCustomSections[ci++];
            return saved ? { ...saved, ...(sec.hidden ? { hidden: true } : {}) } : sec;
          }
          return sec;
        });
      };
      // Which sections, in what order, with their names and icons: every device and every company sees them so.
      await updateMyCandidate({ sectionLayout: sectionLayoutFrom(withSaved(state.sections)) });

      updateState((draft) => {
        draft.basics.links = resolvedLinks;
        draft.sections = withSaved(draft.sections);
      });
      // The CV as the backend now holds it: the next save compares with that (the load effect).
      // It's saved even if this doesn't load; the next save then reads it first.
      await refetchCandidate().catch(() => {
        savedRef.current = null;
      });
    } catch (err) {
      savedRef.current = null;
      pushToast(err?.response?.data?.message || 'Could not save your profile — please try again.');
      return false;
    } finally {
      setSaving(false);
    }

    setDirty(false);
    // Undo would bring back what the backend no longer has.
    dropUndo();
    return true;
  };
  const handleSaveAndView = async () => {
    if (!(await saveCv())) return;
    setSavedMode(true);
    scrollPageToTop('smooth');
  };
  const handleBackToEdit = () => {
    setSavedMode(false);
    scrollPageToTop('smooth');
  };

  // ---------- LEAVING ----------
  // Unsaved changes don't go without a word (user 2026-12-21): Back to profile lists them and asks
  // Save / Discard / Keep editing (UnsavedChangesDialog), and closing or reloading the tab gets the
  // browser's own warning. (The browser's Back button can't be stopped with this app's BrowserRouter.)
  const leaveEditor = () => navigate('/candidate-profile');
  const handleBackToProfile = () => {
    if (!dirty) {
      leaveEditor();
      return;
    }
    // Changed and changed back: the CV is as saved, nothing to lose. (Edited before the CV
    // loaded: nothing to compare with, so it asks without a list.)
    const changes = savedStateRef.current ? describeChanges(savedStateRef.current, state) : [];
    if (savedStateRef.current && !changes.length) {
      leaveEditor();
      return;
    }
    setLeaveChanges(changes);
  };
  const handleLeaveSave = async () => {
    if (await saveCv()) leaveEditor();
    // Not saved: the toast says why, and the editor is there to fix it.
    else setLeaveChanges(null);
  };
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      // Older browsers ask only when this is set.
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const movableIds = state.sections.filter(isMovableSection).map((s) => s.id);
  // The section menu (⋯): the work preferences have none; the summary only hides and deletes.
  const menuFor = (sec) => {
    if (sec.type === 'preferences') return null;
    const menu = {
      hidden: !!sec.hidden,
      onToggleHidden: () => toggleSectionHidden(sec.id),
      onDelete: () => deleteSection(sec.id),
      deleteTitle: sec.title,
    };
    if (!isMovableSection(sec)) return menu;
    const i = movableIds.indexOf(sec.id);
    return {
      ...menu,
      onMoveUp: i > 0 ? () => moveSection(sec.id, -1) : null,
      onMoveDown: i < movableIds.length - 1 ? () => moveSection(sec.id, 1) : null,
    };
  };

  // `overlay`: the lifted copy of a section that follows the pointer while it's dragged.
  const renderSection = (sec, overlay = false) => {
    const common = {
      open: !!openIds[sec.id],
      renaming: renamingId === sec.id,
      menu: menuFor(sec),
      onToggleOpen: () => toggleSectionOpen(sec.id),
      onStartRename: () => startRenameSection(sec.id),
      onRenameCommit: (v) => commitRenameSection(sec.id, v),
      overlay,
    };
    if (sec.kind === 'text') {
      return <TextSection key={sec.id} sec={sec} {...common} onChangeText={(html) => setSectionText(sec.id, html)} />;
    }
    if (sec.kind === 'prefs') {
      return <PrefsSection key={sec.id} sec={sec} {...common} onChangeData={(k, v) => setPrefsField(sec.id, k, v)} />;
    }
    return (
      <ListSection
        key={sec.id}
        sec={sec}
        schema={schemaOf(sec)}
        {...common}
        editingId={editingId}
        freshEntryId={freshEntryId}
        setEditingId={setEditingId}
        onFreshDone={finishFreshEntry}
        onSetKind={(kind) => setSectionKind(sec.id, kind)}
        onAddEntry={() => addEntry(sec.id)}
        onUpdateEntry={(entryId, fn) => updateEntryField(sec.id, entryId, fn)}
        onCancelEntry={(entryId, snapshot) => cancelEntry(sec.id, entryId, snapshot)}
        onToggleVisible={(entryId) => toggleEntryVisible(sec.id, entryId)}
        onDeleteEntry={(entry) => deleteEntry(sec.id, entry)}
        onReorderEntries={(fromId, toId, after) => reorderEntries(sec.id, fromId, toId, after)}
        onMoveEntry={(entryId, dir) => moveEntry(sec.id, entryId, dir)}
      />
    );
  };

  // Stays on top while only the editor under it scrolls (AppLayout). The app's own bar
  // (AppHeader's ui-header: full width, the same logo and height), with the editor's title
  // and buttons in place of the links. Its buttons are tabs like My Ratings; Save and view is
  // the gold one (user 2026-12-21).
  const barTab = ({ label, icon, onClick, disabled, gold = false }) => (
    <span className="tb-tray">
      <button
        type="button"
        className={`tb-tab${gold ? ' tb-tab--gold' : ''} ui-header__nav-item ui-header__item--link`}
        onClick={onClick}
        disabled={disabled}
      >
        <I name={icon} strokeWidth={2.1} />
        <span>{label}</span>
      </button>
    </span>
  );
  const topbar = (
    <header className="ui-header">
      <div className="ui-header__bar">
        <div className="ui-header__brand">
          <span className="ui-header__home">
            <span className="ui-header__logo">
              <img src="/assets/images/talentmon.png" alt="Talentmon" className="ui-header__logo-img" />
            </span>
            <span className="ui-header__wordmark" aria-hidden="true">
              <span className="ui-header__title">
                Talent<span className="ui-header__title-accent">mon</span>
              </span>
            </span>
          </span>
          <span className="tb-title">{savedMode ? 'Your CV · preview' : 'Your CV · editor'}</span>
        </div>
        <div className="ui-header__end">
          <span className={`save-state${dirty ? ' saving' : ''}`}>
            <span className="sdot" />
            <span>{dirty ? 'Unsaved changes' : 'All saved'}</span>
          </span>
          {savedMode ? (
            barTab({ label: 'Back to editing', icon: 'back', onClick: handleBackToEdit })
          ) : (
            <>
              {barTab({ label: 'Back to profile', icon: 'back', onClick: handleBackToProfile, disabled: saving })}
              {barTab({
                label: saving ? 'Saving…' : 'Save and view',
                icon: 'eyeFilled',
                onClick: handleSaveAndView,
                // Locked while the CV loads; if it doesn't load, a click says so and offers Try again.
                disabled: saving || (!candidate && candidateLoading),
                gold: true,
              })}
            </>
          )}
        </div>
      </div>
    </header>
  );

  // Never an empty CV in its place: it would look as if everything were gone. Beside the sections and in the preview.
  const notLoaded = (
    <div className="load-failed" role="alert">
      <h2>Couldn’t load your CV</h2>
      <p>Check your connection and try again.</p>
      <button type="button" className="btn btn-ghost" onClick={() => refetchCandidate().catch(() => {})}>Try again</button>
    </div>
  );

  return (
    <div className="cpe-page">
      <title>Edit profile · Talentmon</title>

      <AppLayout header={topbar}>
        <main className="page">
          {!savedMode ? (
            <div className="wrap">
              <div className="seg" ref={paneRef}>
                <button type="button" className={mobilePane === 'edit' ? 'on' : ''} aria-pressed={mobilePane === 'edit'} onClick={() => setMobilePane('edit')}>
                  Edit
                </button>
                <button type="button" className={mobilePane === 'preview' ? 'on' : ''} aria-pressed={mobilePane === 'preview'} onClick={() => setMobilePane('preview')}>
                  Preview
                </button>
              </div>

              <ContentSwap id={mobilePane}>
                <div className={`edit-grid${mobilePane === 'preview' ? ' show-preview' : ''}`}>
                  <div className="editor-col">
                    <div className="col-head">
                      <div>
                        <h1>Edit profile</h1>
                        {/* The 2026-12-21 CandEditHeaderPick design (04, inline icon keys): the
                            cards' own six dots and section menu (⋯, where Hide section is), the
                            gold arrow for the CV on the right. Under it, that companies get the
                            changes only on Save (user 2026-12-21: not "live", which reads as
                            published). */}
                        <p className="sub sub-keys">
                          <span>Drag</span>
                          <span className="key">
                            <Grip />
                            <span className="sr">the six dots</span>
                          </span>
                          <span>to reorder, hide in</span>
                          <span className="key key--more">
                            <I name="more" strokeWidth={2.4} />
                            <span className="sr">the section menu</span>
                          </span>
                          <span>· preview on the right</span>
                          <span className="key key--gold" aria-hidden="true">
                            <I name="arrowRight" strokeWidth={2.2} />
                          </span>
                        </p>
                        <p className="sub-note">
                          Companies see your changes after <b>Save and view</b>.
                        </p>
                      </div>
                    </div>
                    {/* Sections are dragged by their six dots; while one is, they all fold to their
                        headers and afterwards open again as they were (user, 2026-12-20). */}
                    <ContentSwap
                      id={loadFailed ? 'failed' : 'sections'}
                      fallback={(
                        <Skeleton label="Loading your CV…" className="sections">
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <div key={n} className="sec">
                              <div className="sec-loading">
                                <Bone w={38} h={38} r={11} />
                                <BoneLines widths={n % 2 ? ['34%', '22%'] : ['42%', '18%']} />
                              </div>
                            </div>
                          ))}
                        </Skeleton>
                      )}
                    >
                    {loadFailed ? notLoaded : cvIn && <SectionsFoldedContext.Provider value={sectionsFolded}>
                      <SortableList
                        ids={movableIds}
                        onMove={reorderSections}
                        renderOverlay={(id) => {
                          const sec = state.sections.find((s) => s.id === id);
                          return sec ? renderSection(sec, true) : null;
                        }}
                        keepInPlace
                        onDragStart={() => setSectionsFolded(true)}
                        onDropped={() => setSectionsFolded(false)}
                        labelOf={(id) => state.sections.find((s) => s.id === id)?.title}
                      >
                        <LiveList className="sections">
                          <BasicsSection
                            basics={state.basics}
                            open={!!openIds.basics}
                            onToggleOpen={() => toggleSectionOpen('basics')}
                            onChangeField={setBasicsField}
                            onPhotoUpload={setBasicsPhoto}
                            onPhotoRemove={removeBasicsPhoto}
                            photoBusy={photoBusy}
                            onChangeLink={changeLink}
                            onAddLink={addLink}
                            onRemoveLink={removeLink}
                            photoHidden={!!state.basics.photoHidden}
                            onTogglePhotoHidden={() => updateState((draft) => { draft.basics.photoHidden = !draft.basics.photoHidden; })}
                          />
                          {state.sections.map((sec) => renderSection(sec))}
                          <button type="button" className="add-content" onClick={() => setModalOpen(true)}>
                            <I name="plus" strokeWidth={2.6} />
                            Add section
                          </button>
                        </LiveList>
                      </SortableList>
                    </SectionsFoldedContext.Provider>}
                    </ContentSwap>
                  </div>

                  {/* What the view shows and the Anonymous / Unlocked toggle sit in a white card of their
                      own above the CV (2026-12-21 CandCVStripVariants design, no. 01); the card and the
                      CV stay on screen together while the editor scrolls (user, 2026-12-21). The toggle
                      goes in the order a company sees the CV, as on My CV (user, 2026-12-22). */}
                  <div className="preview-col">
                    <div className="pv-strip">
                      <ContentSwap id={previewMode} className="pv-what">
                        <span className="pv-what-ic">
                          <I name={previewMode === 'self' ? 'lockOpenAlt' : 'lockAlt'} />
                        </span>
                        {/* Anonymous CV hides more than name and contact (photo, employers, links), so
                            it says who you are; each line stays one line, so the CV doesn't move when
                            the toggle switches (user, 2026-12-22). */}
                        <span className="pv-what-text">
                          <b>{previewMode === 'self' ? 'Nothing hidden' : 'Who you are stays hidden'}</b>
                          <span>
                            {previewMode === 'self'
                              ? 'What a company sees once it unlocks you'
                              : 'What a company sees before it unlocks you'}
                          </span>
                        </span>
                      </ContentSwap>
                      {/* My CV's sliding toggle (2026-12-22 CandProfileHeaderPick design, 02; user: the
                          same here, animation included): a white pill slides under the one that's on. */}
                      <div className={`pv-toggle${previewMode === 'self' ? ' is-unlocked' : ''}`} role="radiogroup" aria-label="Preview as">
                        <span className="pv-toggle-pill" aria-hidden="true" />
                        <button
                          type="button"
                          role="radio"
                          className={previewMode === 'company' ? 'on' : ''}
                          aria-checked={previewMode === 'company'}
                          onClick={() => setPreviewMode('company')}
                        >
                          <I name="lockAlt" />
                          Anonymous CV
                        </button>
                        <button
                          type="button"
                          role="radio"
                          className={previewMode === 'self' ? 'on' : ''}
                          aria-checked={previewMode === 'self'}
                          onClick={() => setPreviewMode('self')}
                        >
                          <I name="lockOpenAlt" />
                          Unlocked CV
                        </button>
                      </div>
                    </div>
                    <div className="pv-box">
                      <div className="pv-frame">
                        <div className="pv-scroll" ref={cvScrollRef}>
                          <ContentSwap id={loadFailed ? 'failed' : previewMode} fallback={<CvLoading />}>
                            {loadFailed ? notLoaded : cvIn && <CvPreview state={state} mode={previewMode} pad scale={PREVIEW_SCALE} />}
                          </ContentSwap>
                        </div>
                      </div>
                      <SideScrollbar boxRef={cvScrollRef} />
                    </div>
                  </div>
                </div>
              </ContentSwap>
            </div>
          ) : (
            <div className="saved-wrap">
              <div className="saved-flash">
                <I name="check" strokeWidth={2.4} />
                Your changes have been saved to your CV.
              </div>
              <CvPreview state={state} mode="self" card />
            </div>
          )}
        </main>
      </AppLayout>

      <ToastHost
        toasts={toasts}
        onAction={handleToastAction}
        onDismiss={dismissToast}
        undo={
          undoItems.length > 0 && {
            items: undoItems,
            ms: TOAST_MS,
            onUndo: undoLast,
            onUndoAll: undoAll,
            onDismiss: dismissUndo,
          }
        }
        restored={restored && { ...restored, onDismiss: dismissRestored }}
        onPause={pauseToasts}
        onResume={resumeToasts}
      />
      {leaveChanges && (
        <UnsavedChangesDialog
          changes={leaveChanges}
          saving={saving}
          onKeep={() => setLeaveChanges(null)}
          onDiscard={leaveEditor}
          onSave={handleLeaveSave}
        />
      )}
      <AddContentModal open={modalOpen} onClose={() => setModalOpen(false)} onPick={addSection} taken={state.sections.map((s) => s.type)} />
    </div>
  );
};

export default CandidateProfileEdit;
