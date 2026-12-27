import { useEffect, useState } from 'react';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import { useConfirmDialog } from 'components/ui/ConfirmDialog';
import SectionHead from 'pages/company/company-profile-settings/components/SectionHead';
import styles from 'pages/company/company-profile-settings/styles/company.module.scss';
import { addCatalogAlias, errorText, getAdminCatalog, leaveAsTyped, removeCatalogEntry, saveCatalogEntry } from '../../adminApi';
import { EntryDialog, NameDialog, SameAsDialog } from './CatalogDialogs';
import s from '../settings.module.scss';

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const lower = (text) => text.toLowerCase();

// Rows shown before "Show all".
const FIRST = 40;

const LISTS = [
  { id: 'skills', label: 'Skills' },
  { id: 'certifications', label: 'Certificates' },
  { id: 'industries', label: 'Industries' },
];

// What differs between the two lists candidates can type into.
const OPEN_LISTS = {
  skills: { kind: 'SKILL', noun: 'skill', title: 'Skills', icon: 'Code2', groups: 'skillCategories', groupList: 'skill-categories', groupIds: 'categoryIds', groupNoun: 'category', groupsTitle: 'Categories', allGroups: 'All categories', groupsSub: 'They narrow the skills in Search’s filters.' },
  certifications: { kind: 'CERTIFICATION', noun: 'certificate', title: 'Certificates', icon: 'Award', groups: 'certificationFamilies', groupList: 'certification-families', groupIds: 'familyIds', groupNoun: 'family', groupsTitle: 'Families', allGroups: 'All families', groupsSub: 'They narrow the certificates in Search’s filters.' },
};

/** "Edit" and "Remove" at the end of a row or a chip. */
const RowButtons = ({ name, busy, onEdit, onRemove }) => (
  <span className={s.rowButtons}>
    <button type="button" className={s.rowBtn} title="Edit" aria-label={`Edit ${name}`} disabled={busy} onClick={onEdit}><Icon name="Pencil" size={15} /></button>
    <button type="button" className={styles.teamRemove} title="Remove" aria-label={`Remove ${name}`} disabled={busy} onClick={onRemove}><Icon name="Trash2" size={15} strokeWidth={2.2} /></button>
  </span>
);

const SearchField = ({ label, value, onChange }) => (
  <div className={`${styles.inputIcon} ${s.find}`}>
    <Icon name="Search" size={16} />
    <input type="search" className={styles.finput} aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />
  </div>
);

/** What candidates typed themselves and the list doesn't have: add it, say which entry it is, or leave it. */
const TypedCard = ({ list, typed, canEdit, busy, onAdd, onSame, onLeave }) => {
  const { noun, title } = OPEN_LISTS[list];
  return (
    <div className={styles.card}>
      <SectionHead
        icon="UserPen"
        title="Typed by candidates"
        subtitle={`On their CVs, but not in the ${lower(title)} companies pick from, so nobody can filter by ${typed.length === 1 ? 'it' : 'them'}.`}
      />
      <ul className={styles.memberList} aria-label="Typed by candidates">
        {typed.map((row) => (
          <li className={s.entry} key={row.name}>
            <div className={s.entryMain}>
              <b>{row.name}</b>
              <span>{[row.issuer, `on ${count(row.cvs, 'CV')}`].filter(Boolean).join(' · ')}</span>
            </div>
            {canEdit && (
              <div className={s.typedButtons}>
                <button type="button" className={styles.btnSm} disabled={busy} onClick={() => onAdd(row)}>Add to the list</button>
                <button type="button" className={styles.btnSm} disabled={busy} title={`It’s another name of a ${noun} in the list`} onClick={() => onSame(row)}>Same as…</button>
                <button type="button" className={s.leave} disabled={busy} title="It stays on the CVs as typed and leaves this list" onClick={() => onLeave(row)}>Leave as typed</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

/** The skills or the certificates: found by any of their names, or one group's. */
const EntriesCard = ({ list, catalog, canEdit, busy, onEdit, onRemove }) => {
  const { noun, title, icon, groups, groupIds, allGroups } = OPEN_LISTS[list];
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [showAll, setShowAll] = useState(false);

  const groupName = new Map(catalog[groups].map((g) => [g.id, g.name]));
  const q = lower(query.trim());
  const found = catalog[list].filter(
    (entry) => (!group || entry[groupIds].includes(group)) && (!q || [entry.name, ...entry.aliases, entry.issuer || ''].some((text) => lower(text).includes(q))),
  );
  const shown = showAll ? found : found.slice(0, FIRST);

  return (
    <div className={styles.card}>
      <SectionHead
        icon={icon}
        title={title}
        subtitle={`${count(catalog[list].length, noun)} candidates and companies pick from.`}
        aside={canEdit && <button type="button" className={styles.btnGold} disabled={busy} onClick={() => onEdit({ [groupIds]: group ? [group] : [] })}><Icon name="Plus" size={16} strokeWidth={2.4} />Add {noun}</button>}
      />
      <div className={s.filters}>
        <SearchField label={`Search ${lower(title)}`} value={query} onChange={(text) => { setQuery(text); setShowAll(false); }} />
        <Select
          aria-label={allGroups}
          searchable
          options={[{ value: '', label: allGroups }, ...catalog[groups].map((g) => ({ value: g.id, label: g.name }))]}
          value={group}
          placeholder={allGroups}
          onChange={(id) => { setGroup(id); setShowAll(false); }}
        />
      </div>
      {found.length > 0 && (
        <ul className={styles.memberList} aria-label={title}>
          {shown.map((entry) => (
            <li className={s.entry} key={entry.id}>
              <div className={s.entryMain}>
                <b>{entry.name}</b>
                <span>
                  {[entry.issuer, entry[groupIds].map((id) => groupName.get(id)).join(', '), entry.aliases.length > 0 && `also ${entry.aliases.join(', ')}`].filter(Boolean).join(' · ')}
                </span>
              </div>
              <span className={s.used}>{entry.cvs > 0 && count(entry.cvs, 'CV')}</span>
              {canEdit && <RowButtons name={entry.name} busy={busy} onEdit={() => onEdit(entry)} onRemove={() => onRemove(entry)} />}
            </li>
          ))}
        </ul>
      )}
      {!found.length && <p className={s.none}>No {noun} like that{group ? ` in ${groupName.get(group)}` : ''}.</p>}
      {found.length > shown.length && <button type="button" className={`${styles.btnSm} ${s.showAll}`} onClick={() => setShowAll(true)}>Show all {found.length}</button>}
    </div>
  );
};

/** Skill categories or certificate families. */
const GroupsCard = ({ list, catalog, canEdit, busy, onEdit, onRemove }) => {
  const { noun, groups, groupNoun, groupsTitle, groupsSub } = OPEN_LISTS[list];
  return (
    <div className={styles.card}>
      <SectionHead
        icon="Tags"
        title={groupsTitle}
        subtitle={groupsSub}
        aside={canEdit && <button type="button" className={styles.btnSm} disabled={busy} onClick={() => onEdit({})}><Icon name="Plus" size={15} strokeWidth={2.4} />Add {groupNoun}</button>}
      />
      <ul className={styles.memberList} aria-label={groupsTitle}>
        {catalog[groups].map((g) => (
          <li className={s.entry} key={g.id}>
            <div className={s.entryMain}><b>{g.name}</b></div>
            <span className={s.used}>{count(g.entries, noun)}</span>
            {canEdit && <RowButtons name={g.name} busy={busy} onEdit={() => onEdit(g)} onRemove={() => onRemove(g)} />}
          </li>
        ))}
      </ul>
    </div>
  );
};

const industryUse = ({ jobs, companies }) => [jobs > 0 && `${count(jobs, 'job')} on CVs`, companies > 0 && count(companies, 'company', 'companies')].filter(Boolean).join(', ');

const IndustriesCard = ({ industries, canEdit, busy, onEdit, onRemove }) => {
  const [query, setQuery] = useState('');
  const [openIds, setOpenIds] = useState([]);
  const q = lower(query.trim());
  const has = (entry) => lower(entry.name).includes(q);
  const found = industries.filter((industry) => !q || has(industry) || industry.subIndustries.some(has));

  return (
    <div className={styles.card}>
      <SectionHead
        icon="Factory"
        title="Industries"
        subtitle="For a job on a CV and a company’s profile. Nobody types one, so there is nothing to match here."
        aside={canEdit && <button type="button" className={styles.btnGold} disabled={busy} onClick={() => onEdit('industries', {})}><Icon name="Plus" size={16} strokeWidth={2.4} />Add industry</button>}
      />
      <div className={s.filters}><SearchField label="Search industries and subindustries" value={query} onChange={setQuery} /></div>
      {found.length > 0 && (
        <ul className={styles.memberList} aria-label="Industries">
          {found.map((industry) => {
            const subs = q && !has(industry) ? industry.subIndustries.filter(has) : industry.subIndustries;
            const open = openIds.includes(industry.id) || (!!q && !has(industry));
            return (
              <li key={industry.id} className={s.industry}>
                <div className={s.entry}>
                  <button
                    type="button"
                    className={s.unfold}
                    aria-expanded={open}
                    onClick={() => setOpenIds((ids) => (ids.includes(industry.id) ? ids.filter((id) => id !== industry.id) : [...ids, industry.id]))}
                  >
                    <Icon name="ChevronRight" size={16} />
                    <span className={s.entryMain}><b>{industry.name}</b><span>{count(industry.subIndustries.length, 'subindustry', 'subindustries')}</span></span>
                  </button>
                  <span className={s.used}>{industryUse(industry)}</span>
                  {canEdit && <RowButtons name={industry.name} busy={busy} onEdit={() => onEdit('industries', industry)} onRemove={() => onRemove('industries', industry)} />}
                </div>
                {open && (
                  <ul className={s.subs} aria-label={`${industry.name}: subindustries`}>
                    {subs.map((sub) => (
                      <li className={s.entry} key={sub.id}>
                        <div className={s.entryMain}>{sub.name}</div>
                        <span className={s.used}>{sub.jobs > 0 && count(sub.jobs, 'job')}</span>
                        {canEdit && (
                          <RowButtons name={sub.name} busy={busy} onEdit={() => onEdit('sub-industries', { ...sub, industryId: industry.id })} onRemove={() => onRemove('sub-industries', sub)} />
                        )}
                      </li>
                    ))}
                    {canEdit && (
                      <li><button type="button" className={s.addSub} disabled={busy} onClick={() => onEdit('sub-industries', { industryId: industry.id })}><Icon name="Plus" size={15} strokeWidth={2.4} />Add subindustry</button></li>
                    )}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {!found.length && <p className={s.none}>No industry like that.</p>}
    </div>
  );
};

/**
 * The lists candidates and companies choose from: skills, certificates and industries, and what candidates typed that
 * isn't in them. A change saves at once and the app has it from the next visit. `onTyped`: how many typed names wait
 * (the number beside Catalogs).
 */
const CatalogsTab = ({ canEdit, onTyped, fireToast }) => {
  const [catalog, setCatalog] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [list, setList] = useState('skills');
  // The open form: { type: 'entry' | 'name' | 'same', … }
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmDialog, askConfirm] = useConfirmDialog();

  const show = (next) => {
    setCatalog(next);
    onTyped(next.typed.skills.length + next.typed.certifications.length);
  };

  useEffect(() => {
    let current = true;
    setFailed(false);
    getAdminCatalog()
      .then((data) => current && show(data))
      .catch(() => current && setFailed(true));
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  // From a form: what the server refuses is said in it.
  const save = async (where, id, dto) => {
    show(await saveCatalogEntry(where, id, dto));
    setForm(null);
    fireToast(id ? `${dto.name} saved` : `${dto.name} added`);
  };
  const saveSame = async (where, entry, typed) => {
    show(await addCatalogAlias(where, entry.id, typed));
    setForm(null);
    fireToast(`“${typed}” now counts as ${entry.name}`);
  };
  // From a row
  const run = async (change, done) => {
    setBusy(true);
    try {
      show(await change());
      fireToast(done);
    } catch (err) {
      fireToast(errorText(err, 'Could not save — please try again.'), 'error');
    } finally {
      setBusy(false);
    }
  };
  /** `inUse`: why it can't go yet (the backend would refuse too); `message`: what happens when it goes. */
  const remove = async (where, entry, { inUse, message }) => {
    if (inUse) {
      await askConfirm({ title: `${entry.name} can’t be removed yet`, message: inUse, confirmLabel: 'OK', cancelLabel: 'Close', icon: 'Info' });
      return;
    }
    const yes = await askConfirm({ title: `Remove ${entry.name}?`, message, confirmLabel: 'Remove', tone: 'danger', icon: 'Trash2' });
    if (yes) run(() => removeCatalogEntry(where, entry.id), `${entry.name} removed`);
  };

  if (!catalog) {
    return failed ? (
      <div className={styles.loadError} role="alert">
        <Icon name="CloudOff" size={22} />
        <div>
          <h2>Couldn’t load the catalogs</h2>
          <p>Nothing was changed. Check your connection and try again.</p>
        </div>
        <button type="button" className={styles.btnPrimary} onClick={() => setAttempt((n) => n + 1)}>Try again</button>
      </div>
    ) : <p className={s.loading}>Loading the catalogs…</p>;
  }

  const open = OPEN_LISTS[list];
  const typed = open ? catalog.typed[list] : [];
  const removeEntry = (entry) => remove(list, entry, {
    message: entry.cvs
      ? `It’s on ${count(entry.cvs, 'CV')} and stays there as written, but companies can’t pick it in Search’s filters any more.`
      : 'No CV has it. Candidates and companies can’t pick it any more.',
  });
  const removeGroup = (group) => remove(open.groupList, group, {
    inUse: group.entries > 0 && `It still has ${count(group.entries, open.noun)}. Move ${group.entries === 1 ? 'it' : 'them'} to another ${open.groupNoun} first, or rename this one.`,
    message: 'There is nothing in it.',
  });
  const removeIndustry = (where, entry) => {
    const use = where === 'industries' ? industryUse(entry) : entry.jobs > 0 && `${count(entry.jobs, 'job')} on CVs`;
    return remove(where, entry, {
      inUse: use && `It’s in use: ${use}. You can rename it instead${where === 'industries' ? '' : ', or move it to another industry'}.`,
      message: entry.subIndustries?.length ? `Its ${count(entry.subIndustries.length, 'subindustry', 'subindustries')} go with it. Nobody uses them.` : 'Nobody uses it.',
    });
  };

  return (
    <div className={styles.stack}>
      <div className={s.lists} role="group" aria-label="Catalog">
        {LISTS.map((l) => {
          const waiting = catalog.typed[l.id]?.length || 0;
          return (
            <button key={l.id} type="button" className={list === l.id ? s.on : undefined} aria-pressed={list === l.id} onClick={() => setList(l.id)}>
              {l.label}
              {waiting > 0 && <span className={s.waiting} title={`${waiting} typed by candidates`}>{waiting}</span>}
            </button>
          );
        })}
      </div>

      {!canEdit && (
        <div className={styles.readOnlyNote}>
          <Icon name="Lock" size={15} />
          An Analyst can look at the catalogs. An Owner or an Admin changes them.
        </div>
      )}

      {open ? (
        <>
          {typed.length > 0 && (
            <TypedCard
              list={list}
              typed={typed}
              canEdit={canEdit}
              busy={busy}
              onAdd={(row) => setForm({ type: 'entry', entry: { name: row.name, issuer: row.issuer } })}
              onSame={(row) => setForm({ type: 'same', typed: row.name })}
              onLeave={(row) => run(() => leaveAsTyped(open.kind, row.name), `“${row.name}” stays as typed`)}
            />
          )}
          <EntriesCard key={list} list={list} catalog={catalog} canEdit={canEdit} busy={busy} onEdit={(entry) => setForm({ type: 'entry', entry })} onRemove={removeEntry} />
          <GroupsCard
            list={list}
            catalog={catalog}
            canEdit={canEdit}
            busy={busy}
            onEdit={(entry) => setForm({ type: 'name', list: open.groupList, noun: open.groupNoun, entry })}
            onRemove={removeGroup}
          />
        </>
      ) : (
        <IndustriesCard
          industries={catalog.industries}
          canEdit={canEdit}
          busy={busy}
          onEdit={(where, entry) => setForm({
            type: 'name',
            list: where,
            noun: where === 'industries' ? 'industry' : 'subindustry',
            sub: entry.id && 'A new name also goes on the CVs, company profiles and saved filters that have this one.',
            entry,
          })}
          onRemove={removeIndustry}
        />
      )}

      {form?.type === 'entry' && <EntryDialog list={list} entry={form.entry} catalog={catalog} onSave={save} onClose={() => setForm(null)} />}
      {form?.type === 'name' && <NameDialog {...form} catalog={catalog} onSave={save} onClose={() => setForm(null)} />}
      {form?.type === 'same' && <SameAsDialog list={list} typed={form.typed} catalog={catalog} onSave={saveSame} onClose={() => setForm(null)} />}
      {confirmDialog}
    </div>
  );
};

export default CatalogsTab;
