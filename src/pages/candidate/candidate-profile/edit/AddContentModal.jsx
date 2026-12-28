import { useEffect } from 'react';
import { closing } from 'components/ui/closing';
import { CATALOG } from './data';

// Add section, per the 2026-12-17 CandAddSection design: the sections in three groups, two to a
// row, and Custom as its own card under them. `taken`: the types the CV already has. Each section
// comes once (one Projects, one Courses, ...); only Custom can be added again and again. A section
// the CV has stays in the list, greyed with an "Added" pill and not clickable, so the candidate
// still sees what is used and what can still be added.

const GROUPS = [
  { label: 'Core', types: ['summary', 'experience', 'education', 'skills', 'languages'] },
  { label: 'Credentials', types: ['certificates', 'courses', 'awards', 'publications'] },
  { label: 'About you', types: ['projects', 'organisations', 'website', 'interests'] },
];

const Svg = ({ size = 18, width = 1.9, children }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

// The design's icons, one per section.
const ICONS = {
  summary: <path d="M4 6h16M4 10h16M4 14h10M4 18h7" />,
  experience: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2.5" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18" />
    </>
  ),
  education: (
    <>
      <path d="M2.5 9 12 4.5 21.5 9 12 13.5z" />
      <path d="M6.5 11v5c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-5" />
    </>
  ),
  skills: <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />,
  languages: (
    <>
      <path d="M4 5h8M8 3v2M6 5c0 4 2.5 7 6 8.5M10 5c0 3.5-2.5 6.5-6 8" />
      <path d="M13 21l4-9 4 9M14.5 18h5" />
    </>
  ),
  certificates: (
    <>
      <circle cx="12" cy="9" r="5.5" />
      <path d="M9 13.8 7.5 21l4.5-2.3 4.5 2.3-1.5-7.2" />
    </>
  ),
  courses: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
    </>
  ),
  awards: (
    <>
      <path d="M7 4h10v4.5a5 5 0 0 1-10 0z" />
      <path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5A3.5 3.5 0 0 1 16.5 11" />
      <path d="M12 13.5V17M8.5 21h7" />
    </>
  ),
  publications: (
    <>
      <path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M14 3v5h5M9 13h6M9 17h6" />
    </>
  ),
  projects: <path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  organisations: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2" />
      <path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 13.9c1.9.6 3 2.4 3 5.1" />
    </>
  ),
  website: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </>
  ),
  interests: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  custom: <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7z" />,
};

const CHECK = <path d="M5 12.5l4.2 4.2L19 7" />;
const PLUS = <path d="M12 5v14M5 12h14" />;

const BY_TYPE = Object.fromEntries(CATALOG.map((item) => [item.type, item]));
const STANDARD = CATALOG.filter((item) => item.type !== 'custom');

const AddContentModal = ({ open, onClose, onPick, taken = [] }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const added = STANDARD.filter((item) => taken.includes(item.type)).length;

  return (
    <div ref={closing} className="as-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="as-modal" role="dialog" aria-modal="true" aria-labelledby="addModalTitle">
        <header className="as-head">
          <div className="as-head-text">
            <h2 id="addModalTitle">Add section</h2>
            <p>Choose what to add to your CV. You can rename, move or delete it later.</p>
          </div>
          <button type="button" className="as-x" aria-label="Close" onClick={onClose}>
            <Svg size={17} width={2.2}>
              <path d="M6 6l12 12M18 6L6 18" />
            </Svg>
          </button>
        </header>

        <div className="as-body">
          {GROUPS.map((group) => (
            <section key={group.label} className="as-group">
              <h3 className="as-group-label">
                {group.label}
                <span aria-hidden="true" />
              </h3>
              <div className="as-grid">
                {group.types.map((type) => {
                  const item = BY_TYPE[type];
                  const used = taken.includes(type);
                  return (
                    <button key={type} type="button" className="as-opt" disabled={used} onClick={() => onPick(item)}>
                      <span className="as-opt-icon" aria-hidden="true">
                        <Svg>{ICONS[type]}</Svg>
                      </span>
                      <span className="as-opt-text">
                        <span className="as-opt-title">{item.title}</span>
                        <span className="as-opt-desc">{item.desc}</span>
                      </span>
                      {used ? (
                        <span className="as-added">
                          <Svg size={13} width={2.8}>
                            {CHECK}
                          </Svg>
                          Added
                        </span>
                      ) : (
                        <span className="as-plus" aria-hidden="true">
                          <Svg size={14} width={2.4}>
                            {PLUS}
                          </Svg>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

          <button type="button" className="as-custom" onClick={() => onPick(BY_TYPE.custom)}>
            <span className="as-custom-icon" aria-hidden="true">
              <Svg size={20}>{ICONS.custom}</Svg>
            </span>
            <span className="as-opt-text">
              <span className="as-custom-title">Custom section</span>
              <span className="as-custom-desc">{BY_TYPE.custom.desc}</span>
            </span>
            <span className="as-create">
              <Svg size={15} width={2.6}>
                {PLUS}
              </Svg>
              Create
            </span>
          </button>
        </div>

        <footer className="as-foot">
          {added === STANDARD.length ? (
            <span className="as-foot-note">
              <Svg size={14} width={2.6}>
                {CHECK}
              </Svg>
              All {STANDARD.length} standard sections are already on your CV.
            </span>
          ) : (
            <span className="as-foot-note">
              {added} of {STANDARD.length} standard sections are on your CV.
            </span>
          )}
          <button type="button" className="as-cancel" onClick={onClose}>
            Cancel
          </button>
        </footer>
      </div>
    </div>
  );
};

export default AddContentModal;
