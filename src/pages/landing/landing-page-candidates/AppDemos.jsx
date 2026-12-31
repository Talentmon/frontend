import { useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import Select from 'components/ui/Select';
import { DEFAULT_SALARY_VIEW } from 'lib/salaryView';
import CvSections from 'pages/candidate/candidate-profile/cv/CvSections';
import { CvBanner, CvHeader, CvSheet, unlockText } from 'pages/candidate/candidate-profile/cv/CvParts';
import CompanyProfileCard from 'pages/candidate/company-details/components/CompanyProfileCard';
import CompanyCard from 'pages/candidate/company-list/CompanyCard';
import list from 'pages/candidate/company-list/styles/companyList.module.scss';
import { RatingForm } from 'pages/candidate/my-ratings/components/RatingModal';
import {
  BalanceChange,
  SalaryClause,
  UnlockCandidate,
  UnlockHead,
  UnlockReveals,
} from 'pages/company/candidate-search-dashboard/components/UnlockModalParts';
import unlock from 'pages/company/candidate-search-dashboard/styles/unlockModal.module.scss';
import { cn } from 'utils/cn';
import { formatCredits } from 'utils/formatCredits';
import { COMPANIES, EMILY, EMILY_LOCKED, PROFILE, RATED, REVIEWS } from './example';

// The app's screens on this page. They are the app's own components with a made-up candidate and
// companies (example.js), so when a screen changes in the app it changes here too.

/**
 * What holds a screen: inside it the page's own rules for headings, links and buttons don't apply
 * (styles.scss, $page). `label`: a screen that is only looked at, and what it shows.
 */
const AppView = ({ label, className, children }) => (
  <div className={cn('app-view', className)} role={label && 'img'} aria-label={label}>
    {label ? <div inert>{children}</div> : children}
  </div>
);

const CV_VIEWS = [
  { anonymous: true, label: 'Anonymous CV', shackle: 'M8 10.5V8a4 4 0 0 1 8 0v2.5' },
  { anonymous: false, label: 'Unlocked CV', shackle: 'M8 10.5V8a4 4 0 0 1 7.6-1.7' },
];

/** The CV, with My CV's Anonymous / Unlocked toggle over it. */
export const DemoCv = () => {
  const [anonymous, setAnonymous] = useState(false);
  return (
    <AppView className="cv-doc fx">
      <span className="cv-doc-tag">Standardized CV</span>
      <div className="cv-views">
        <div className={cn('cv-toggle', !anonymous && 'is-unlocked')} role="radiogroup" aria-label="CV view">
          <span className="cv-toggle-pill" aria-hidden="true" />
          {CV_VIEWS.map((view) => {
            const on = anonymous === view.anonymous;
            return (
              <button key={view.label} type="button" role="radio" aria-checked={on} className={on ? 'on' : undefined} onClick={() => setAnonymous(view.anonymous)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d={view.shackle} /></svg>
                {view.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="cv-doc-scroll">
        <ContentSwap id={anonymous ? 'anonymous' : 'unlocked'}>
          <CvSheet pad compact fit={878} valueSize={14} contactSize={13.12} contactHeight={35}>
            {anonymous && (
              <CvBanner>
                What a company sees first. Your <strong>name, photo, contact, employers and links</strong> stay hidden until it spends a credit to unlock you.
              </CvBanner>
            )}
            <CvHeader
              anonymous={anonymous}
              initials={EMILY.initials}
              name={EMILY.name}
              role={EMILY.role}
              years={EMILY.years}
              location={EMILY.location}
              contacts={EMILY.contacts}
              lockText={unlockText(1)}
            />
            <CvSections sections={EMILY.sections} anonymous={anonymous} />
          </CvSheet>
        </ContentSwap>
      </div>
    </AppView>
  );
};

/** What a company confirms before it unlocks a candidate. */
export const DemoUnlock = () => (
  <AppView
    className="unlock-demo fx"
    label="The window a company confirms to unlock you: 1 Credit, and the salary clause with your salary minimum, €3,200 net per month"
  >
    <section className={cn(unlock.modal, 'unlock-window')}>
      <span className={unlock.close}><Icon name="X" size={18} strokeWidth={2.2} /></span>
      <UnlockHead eyebrow="Unlocking profile" title="Unlock this candidate?" />
      <div className={unlock.candidate}>
        <UnlockCandidate candidate={EMILY_LOCKED} salaryView={DEFAULT_SALARY_VIEW} />
        <div className={unlock.rule} />
        <UnlockReveals />
      </div>
      <dl className={unlock.rows}>
        <div className={unlock.row}>
          <dt>Price</dt>
          <dd className={unlock.price}>{formatCredits(1)}</dd>
        </div>
        <div className={unlock.row}>
          <dt>Balance after</dt>
          <BalanceChange now={25} cost={1} />
        </div>
      </dl>
      <SalaryClause candidate={EMILY_LOCKED} salaryView={DEFAULT_SALARY_VIEW} />
      <div className={unlock.actions}>
        <span className={unlock.go}><Icon name="Unlock" size={18} strokeWidth={2.1} />Confirm unlock</span>
        <span className={cn(unlock.cancel, 'unlock-cancel')}>Cancel</span>
      </div>
    </section>
  </AppView>
);

/** The bell's row a candidate gets with every unlock. */
export const DemoNotification = () => (
  <AppView className="notif-demo" label={`A notification: ${RATED.company.company} unlocked your profile, 5 min ago`}>
    <div className="ui-notif__row ui-notif__row--unread">
      <span className="ui-notif__top">
        <span className="ui-notif__icon" style={{ background: '#FDF3E1', color: '#9A6410' }}><Icon name="LockOpen" size={18} strokeWidth={2} /></span>
        <span className="ui-notif__line ui-notif__line--unread"><strong className="ui-notif__strong">{RATED.company.company}</strong> unlocked your profile</span>
        <span className="ui-notif__unread-dot" />
      </span>
      <span className="ui-notif__body">
        <span className="ui-notif__desc">
          A company purchased access to your full profile and contact details.
          <span className="ui-notif__dot-sep">·</span>
          <span className="ui-notif__time">5 min ago</span>
        </span>
      </span>
    </div>
  </AppView>
);

/** My ratings' form, to try out: Save, Cancel and the x put the example back. */
export const DemoRating = () => {
  const [round, setRound] = useState(0);
  const startOver = () => setRound((n) => n + 1);
  return (
    <AppView className="rating-demo fx">
      <RatingForm key={round} mode="new" {...RATED} onSave={startOver} onClose={startOver} />
    </AppView>
  );
};

const FILTERS = ['Location', 'Industry', 'Size', 'Rating', 'Candidate salary'];

/** The Companies page: its search and filters, and a few companies. */
export const DemoCompanies = () => (
  <AppView
    className="companies-demo fx"
    label="The list of companies: each with its rating and how often it honored the salary minimum. Your own employer is marked, it can't see you"
  >
    <div className={list.filters}>
      <span className={list.search}>
        <Icon name="Search" size={17} strokeWidth={2.1} />
        <input type="search" placeholder="Search companies by name" readOnly />
      </span>
      <div className={cn(list.pills, 'companies-pills')}>
        {FILTERS.map((name, i) => <Select key={name} id={`demo-filter-${i + 1}`} className={list.pill} placeholder={name} />)}
        <span className={list.divider} />
        <Select
          id="demo-sort"
          className={list.pill}
          value="recommended"
          options={[{ value: 'recommended', label: 'Recommended' }]}
          renderLabel={({ label }) => <><span className={list.pillMuted}>Sort</span> <strong>{label}</strong></>}
        />
      </div>
    </div>
    <div className="companies-grid">
      {COMPANIES.map((c) => <CompanyCard key={c.id} c={c} example />)}
    </div>
  </AppView>
);

/** A company's page, opened on its reputation; the tabs and the comments work. */
export const DemoCompanyProfile = () => (
  <AppView className="company-demo fx">
    <CompanyProfileCard company={PROFILE} reviews={REVIEWS} initialTab="reputation" nameAs="h3" />
  </AppView>
);
