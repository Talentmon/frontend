import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { closing } from 'components/ui/closing';
import Icon from 'components/AppIcon';
import Combobox from 'components/ui/Combobox';
import Select from 'components/ui/Select';
import useDialogFocus from 'hooks/useDialogFocus';
import { errorText } from '../../adminApi';
import dialog from '../../components/formDialog.module.scss';
import s from '../settings.module.scss';

// Mirrors catalog.dto.ts on the backend.
const NAME_MAX = { skills: 100, certifications: 200 };

const lower = (text) => text.trim().toLowerCase();
const clean = (text) => text.trim().replace(/\s+/g, ' ');

/**
 * The frame every form here has: title, fields, what the server refused, Save and Cancel. `values`: what would be
 * saved now. `onSave(values)` rejects to keep the form open; what was refused shows until the values change.
 */
const FormDialog = ({ title, sub, values, ready, saveLabel = 'Save', initialFocus, onSave, onClose, children }) => {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState(null); // { values, why }
  const written = JSON.stringify(values);
  const error = refused && refused.values === written ? refused.why : '';
  useDialogFocus(ref, { onClose, disabled: busy, initialFocus });

  const submit = async (e) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setRefused(null);
    try {
      await onSave(values);
    } catch (err) {
      setRefused({ values: written, why: errorText(err, 'Could not save. Please try again.') });
      setBusy(false);
    }
  };

  // No close on a click outside: these forms hold typed text.
  return createPortal(
    <div ref={closing} className={dialog.overlay}>
      <form ref={ref} className={dialog.dialog} role="dialog" aria-modal="true" aria-labelledby="catalogDialogTitle" onSubmit={submit} noValidate>
        <h3 id="catalogDialogTitle" className={dialog.title}>{title}</h3>
        {sub && <p className={dialog.sub}>{sub}</p>}
        <div className={s.dialogFields}>{children}</div>
        {error && <p className={dialog.error} role="alert">{error}</p>}
        <div className={dialog.actions}>
          <button type="submit" className={dialog.confirm} disabled={!ready || busy}>{busy ? 'Saving…' : saveLabel}</button>
          <button type="button" className={dialog.cancel} disabled={busy} onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>,
    document.body,
  );
};

const Field = ({ id, label, hint, children }) => (
  <div>
    <label className={s.dialogLabel} htmlFor={id}>{label}</label>
    {children}
    {hint && <p className={s.dialogHint}>{hint}</p>}
  </div>
);

/** The other names, as chips. Enter or a comma adds what is typed; leaving the field adds it too. */
const NamesInput = ({ id, names, maxLength, onChange }) => {
  const [draft, setDraft] = useState('');
  const add = () => {
    const name = clean(draft);
    setDraft('');
    if (name && !names.some((n) => lower(n) === lower(name))) onChange([...names, name]);
  };
  return (
    <div className={s.names}>
      {names.map((name) => (
        <span className={s.nameChip} key={name}>
          {name}
          <button type="button" aria-label={`Remove ${name}`} onClick={() => onChange(names.filter((n) => n !== name))}><Icon name="X" size={13} strokeWidth={2.4} /></button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        maxLength={maxLength}
        autoComplete="off"
        placeholder={names.length ? '' : 'Type one and press Enter'}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={add}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' && draft.trim()) || e.key === ',') {
            e.preventDefault();
            add();
          } else if (e.key === 'Backspace' && !draft && names.length) {
            onChange(names.slice(0, -1));
          }
        }}
      />
    </div>
  );
};

/**
 * One skill or certificate (`list`: skills / certifications): its name, the groups it is in, its other names and, for
 * a skill, which of the names are also everyday words. `entry`: the one being changed, or what a new one starts with.
 */
export const EntryDialog = ({ list, entry, catalog, onSave, onClose }) => {
  const skill = list === 'skills';
  const [name, setName] = useState(entry.name || '');
  const [issuer, setIssuer] = useState(entry.issuer || '');
  const [groups, setGroups] = useState((skill ? entry.categoryIds : entry.familyIds) || []);
  const [aliases, setAliases] = useState(entry.aliases || []);
  const [everyday, setEveryday] = useState(entry.everydayForms || []);

  const options = (skill ? catalog.skillCategories : catalog.certificationFamilies).map((g) => ({ value: g.id, label: g.name }));
  // Another name than it had, or than the candidates typed: that one stays among its other names. For a saved entry
  // the backend sees to it.
  const renamed = entry.name && clean(name) && lower(name) !== lower(entry.name);
  const known = aliases.some((alias) => renamed && lower(alias) === lower(entry.name));
  const saved = { name: clean(name), aliases: renamed && !entry.id && !known ? [...aliases, entry.name] : aliases };
  // One- and two-letter names are matched exactly as written anyway.
  const forms = [saved.name, ...aliases, ...(renamed ? [entry.name] : [])].filter((form, i, all) => form.length > 2 && all.findIndex((f) => lower(f) === lower(form)) === i);
  const ready = !!saved.name && groups.length > 0 && (skill || !!issuer.trim());
  const noun = skill ? 'skill' : 'certificate';

  return (
    <FormDialog
      title={entry.id ? `Edit ${entry.name}` : `Add a ${noun}`}
      sub={entry.id ? null : 'Candidates can pick it on their CV and companies in Search’s filters, right away.'}
      saveLabel={entry.id ? 'Save' : `Add ${noun}`}
      ready={ready}
      initialFocus="#entry-name"
      values={skill
        ? { ...saved, categoryIds: groups, everydayForms: everyday.filter((word) => forms.some((form) => lower(form) === word)) }
        : { ...saved, issuer: clean(issuer), familyIds: groups }}
      onSave={(values) => onSave(list, entry.id, values)}
      onClose={onClose}
    >
      <Field
        id="entry-name"
        label="Name"
        hint={renamed && `“${entry.name}” stays among its other names, so CVs and saved filters that say it still count.`}
      >
        <input id="entry-name" className={s.dialogInput} value={name} maxLength={NAME_MAX[list]} autoComplete="off" onChange={(e) => setName(e.target.value)} />
      </Field>

      {!skill && (
        <Field id="entry-issuer" label="Issuing organization" hint="Pick one, or type a new one.">
          <Combobox id="entry-issuer" value={issuer} options={[...new Set(catalog.certifications.map((c) => c.issuer))].sort((a, b) => a.localeCompare(b))} placeholder="e.g. Microsoft" onChange={setIssuer} />
        </Field>
      )}

      <Field id="entry-groups" label={skill ? 'Categories' : 'Families'}>
        <Select
          id="entry-groups"
          multiple
          searchable
          aria-label={skill ? 'Categories' : 'Families'}
          options={options}
          value={groups}
          placeholder="Pick at least one"
          multipleLabel={() => options.filter((o) => groups.includes(o.value)).map((o) => o.label).join(', ')}
          onChange={setGroups}
        />
      </Field>

      <Field id="entry-aliases" label="Other names" hint={skill ? 'Other ways people write it, like “Postgres” for PostgreSQL. They all count as this skill.' : 'Other ways people write it. They all count as this certificate.'}>
        <NamesInput id="entry-aliases" names={aliases} maxLength={NAME_MAX[list]} onChange={setAliases} />
      </Field>

      {skill && forms.length > 0 && (
        <fieldset className={s.everyday}>
          <legend className={s.dialogLabel}>Also an everyday word?</legend>
          <div className={s.everydayList}>
            {forms.map((form) => {
              const word = lower(form);
              const on = everyday.includes(word);
              return (
                <label key={word} className={s.check}>
                  <input type="checkbox" checked={on} onChange={() => setEveryday(on ? everyday.filter((w) => w !== word) : [...everyday, word])} />
                  {form}
                </label>
              );
            })}
          </div>
          <p className={s.dialogHint}>Like React or Less: in a job’s description a ticked name counts only when written with its capital letter, so “react quickly” isn’t the skill.</p>
        </fieldset>
      )}
    </FormDialog>
  );
};

/** A category, a family, an industry or a subindustry: a name, and for a subindustry the industry it is in. */
export const NameDialog = ({ list, entry, noun, sub, catalog, onSave, onClose }) => {
  const [name, setName] = useState(entry.name || '');
  const [industryId, setIndustryId] = useState(entry.industryId || '');
  const inIndustry = list === 'sub-industries';
  const moving = inIndustry && entry.id && industryId !== entry.industryId;

  return (
    <FormDialog
      title={entry.id ? `Edit ${entry.name}` : `Add ${/^[aeiou]/.test(noun) ? 'an' : 'a'} ${noun}`}
      sub={sub}
      saveLabel={entry.id ? 'Save' : `Add ${noun}`}
      ready={!!clean(name) && (!inIndustry || !!industryId)}
      initialFocus="#group-name"
      values={{ name: clean(name), ...(inIndustry ? { industryId } : {}) }}
      onSave={(values) => onSave(list, entry.id, values)}
      onClose={onClose}
    >
      <Field id="group-name" label="Name">
        <input id="group-name" className={s.dialogInput} value={name} maxLength={100} autoComplete="off" onChange={(e) => setName(e.target.value)} />
      </Field>
      {inIndustry && (
        <Field id="group-industry" label="Industry" hint={moving && 'The jobs on CVs that have it move with it.'}>
          <Select id="group-industry" searchable aria-label="Industry" options={catalog.industries.map((i) => ({ value: i.id, label: i.name }))} value={industryId} placeholder="Select industry" onChange={setIndustryId} />
        </Field>
      )}
    </FormDialog>
  );
};

/** What a candidate typed is an entry of the list under another name. */
export const SameAsDialog = ({ list, typed, catalog, onSave, onClose }) => {
  const [text, setText] = useState('');
  const entries = catalog[list];
  const match = entries.find((entry) => lower(entry.name) === lower(text));
  const noun = list === 'skills' ? 'skill' : 'certificate';

  return (
    <FormDialog
      title={`“${typed}” is the same as…`}
      sub={`From then on it counts as that ${noun}: a company that searches for it finds these CVs too. What the candidates wrote stays as it is.`}
      ready={!!match}
      initialFocus="#same-as"
      values={match?.id}
      onSave={() => onSave(list, match, typed)}
      onClose={onClose}
    >
      <Field id="same-as" label={list === 'skills' ? 'Skill' : 'Certificate'} hint={text.trim() && !match ? 'Pick it from the list.' : null}>
        <Combobox id="same-as" value={text} options={entries.map((entry) => entry.name)} placeholder={`Type to find a ${noun}`} onChange={setText} />
      </Field>
    </FormDialog>
  );
};
