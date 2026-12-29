import { useMemo, useRef } from 'react';
import LiveList from 'components/ui/LiveList';
import SectionShell from './SectionShell';
import { I } from './icons';
import { initials, PHONE_CODES, DEFAULT_PHONE_CODE } from './data';
import FlagSelect from './FlagSelect';
import Dropdown from './Dropdown';
import { COUNTRY_NAMES } from 'utils/countries';
import { ACCEPTED_IMAGE_TYPES } from 'utils/resizeImage';

/** Name, photo and contact: always the top card (no menu, no move). */
const BasicsSection = ({ basics, open, onToggleOpen, onChangeField, onPhotoUpload, onPhotoRemove, photoBusy, onChangeLink, onAddLink, onRemoveLink, photoHidden, onTogglePhotoHidden }) => {
  const fileRef = useRef(null);
  const b = basics;

  const phoneCodeGroups = useMemo(() => {
    const sorted = [...PHONE_CODES].sort((a, b2) => a.country.localeCompare(b2.country));
    return [{ options: sorted.map((c) => ({ value: c.code, iso: c.iso, label: c.code, title: c.country })) }];
  }, []);

  const missing = (key) => !String(b[key] || '').trim();
  const tf = (key, label, ph, { optional = false, maxLength, className = '' } = {}) => {
    const invalid = !optional && missing(key);
    return (
      <div className={`field ${className}${invalid ? ' invalid' : ''}`.trim()} key={key}>
        <label htmlFor={`basics-${key}`}>
          {label}
        </label>
        <input id={`basics-${key}`} type="text" placeholder={ph || ''} value={b[key] || ''} maxLength={maxLength} onChange={(e) => onChangeField(key, e.target.value)} />
        {invalid && <span className="field-hint error">This field is required.</span>}
      </div>
    );
  };
  // A saved country that isn't on the list stays selectable.
  const countries = b.country && !COUNTRY_NAMES.includes(b.country) ? [b.country, ...COUNTRY_NAMES] : COUNTRY_NAMES;

  return (
    <SectionShell sectionKey="basics" icon="basics" title="Basics" meta="Name, photo and contact" renamable={false} movable={false} open={open} onToggleOpen={onToggleOpen}>
      <div className="basics-photo">
        <div className={`avatar-wrap${b.photo && photoHidden ? ' photo-hidden' : ''}`}>
          <div className="avatar">{b.photo ? <img alt="" src={b.photo} /> : initials(b.name)}</div>
          {b.photo && (
            <button type="button" className="avatar-overlay" onClick={onTogglePhotoHidden} title={photoHidden ? 'Show photo on CV' : 'Hide photo from CV'}>
              <I name={photoHidden ? 'eyeoff' : 'eye'} />
            </button>
          )}
        </div>
        <div className="photo-acts">
          <span className="ptitle">Photo</span>
          <div className="row">
            <button type="button" className="ph-upload" disabled title="Photo upload is temporarily unavailable">
              <I name="camera" strokeWidth={1.9} />
              Upload unavailable
            </button>
            <button type="button" className="ph-remove" disabled={photoBusy || !b.photo} onClick={onPhotoRemove}>
              {photoBusy ? 'Removing…' : 'Remove'}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES.join(',')}
            className="sr"
            onChange={(e) => {
              const file = e.target.files && e.target.files[0];
              e.target.value = '';
              if (!file) return;
              onPhotoUpload(file);
            }}
          />
        </div>
      </div>
      <div className="ed-note">
        <I name="info" strokeWidth={1.9} />
        <span>Professional CVs don’t include a photo — content and experience speak for themselves.</span>
      </div>

      {tf('name', 'Full name', 'e.g. Jovana Kovacevic')}
      <div className="frow">
        {/* The position on the companies' cards: 100 characters at most (backend too). */}
        {tf('role', 'Position', 'e.g. Product Designer', { maxLength: 100, className: 'grow' })}
        <div className="field years">
          <label htmlFor="basics-years">Years</label>
          <input id="basics-years" type="text" value={b.years || '0'} disabled title="Worked out from your jobs under Experience" />
        </div>
      </div>
      <div className="frow">
        {tf('location', 'City', 'e.g. Belgrade', { className: 'half' })}
        <div className={`field half${missing('country') ? ' invalid' : ''}`}>
          <label>Country</label>
          <Dropdown
            ariaLabel="Country"
            value={b.country || ''}
            onChange={(v) => onChangeField('country', v)}
            options={countries}
            placeholder="Select country"
            searchable
            searchPlaceholder="Search countries…"
          />
          {missing('country') && <span className="field-hint error">This field is required.</span>}
        </div>
      </div>
      <div className={`field${missing('phone') ? ' invalid' : ''}`}>
        <label htmlFor="basics-phone">Phone</label>
        <div className="phone-group">
          <FlagSelect
            className="phone-code"
            fitOptions
            ariaLabel="Country code"
            value={b.phoneCode || DEFAULT_PHONE_CODE}
            onChange={(v) => onChangeField('phoneCode', v)}
            groups={phoneCodeGroups}
          />
          <input
            id="basics-phone"
            type="text"
            className="phone-number"
            placeholder="64 118 9920"
            value={b.phone || ''}
            onChange={(e) => onChangeField('phone', e.target.value)}
          />
        </div>
        {missing('phone') && <span className="field-hint error">This field is required.</span>}
      </div>
      <div className="field">
        <label htmlFor="basics-email">Email</label>
        <input id="basics-email" type="text" value={b.email || ''} disabled title="Managed by your account sign-in — cannot be edited here" />
      </div>
      {tf('linkedin', 'LinkedIn', '/in/username', { optional: true })}

      <div className="field">
        <label>Other links</label>
        <LiveList className="links-list">
          {(b.links || []).map((lk) => (
            <div className="link-row" key={lk.id}>
              <input
                type="text"
                className="lk-label"
                aria-label="Link name"
                placeholder="Name (e.g. Portfolio)"
                value={lk.label || ''}
                onChange={(e) => onChangeLink(lk.id, 'label', e.target.value)}
              />
              <input
                type="url"
                className="lk-url"
                aria-label="Link address"
                placeholder="https://…"
                value={lk.url || ''}
                onChange={(e) => onChangeLink(lk.id, 'url', e.target.value)}
              />
              <button type="button" className="ee-ib del" aria-label="Remove link" title="Remove" onClick={() => onRemoveLink(lk.id)}>
                <I name="trashAlt" strokeWidth={1.9} />
              </button>
            </div>
          ))}
          <button type="button" className="add-entry" onClick={onAddLink}>
            <I name="plus" strokeWidth={2.4} />
            Add link
          </button>
        </LiveList>
      </div>

      <div className="ed-note green">
        <I name="lock" strokeWidth={1.9} />
        <span>
          Your name, photo and contact info are hidden from companies until they spend a credit to unlock you. A hidden photo isn’t shown on the
          CV, but the company still sees it on the unlocked card. If no photo is set, your initials are shown.
        </span>
      </div>
    </SectionShell>
  );
};

export default BasicsSection;
