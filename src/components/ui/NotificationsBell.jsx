import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';
import Icon from '../AppIcon';
import apiClient from '../../lib/apiClient';
import useSlidingThumb from '../../hooks/useSlidingThumb';
import ContentSwap from './ContentSwap';
import Skeleton, { BoneRows } from './Skeleton';
import { closing } from './closing';
import { HEADER_FOCUS, headerTray } from './headerStyles';

const FALLBACK_LOOK = { icon: 'Bell', bg: '#EEF1F5', fg: '#3E4C5E' };

const relativeTime = (iso) => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

// "This month", then one group per earlier month ("October", "December 2025").
const groupLabel = (iso, now) => {
  const d = new Date(iso);
  if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) return 'This month';
  const month = d.toLocaleDateString('en-GB', { month: 'long' });
  return d.getFullYear() === now.getFullYear() ? month : `${month} ${d.getFullYear()}`;
};

const groupByMonth = (list) => {
  const now = new Date();
  const groups = [];
  list.forEach((n) => {
    const label = groupLabel(n?.createdAt, now);
    let g = groups[groups.length - 1];
    if (!g || g.label !== label) {
      g = { label, items: [] };
      groups.push(g);
    }
    g.items.push(n);
  });
  return groups;
};

const ownLink = (n) => n?.link || null;

// An unread row's title keeps room on the right for its dot.
// With nothing unread no row needs it, so the panel opens narrower.
const PANEL_WIDTH = 352;
const PANEL_WIDTH_ALL_READ = 320;
// Side of the rotated square that draws the arrow: its (rounded) tip ends 2px under
// the bell, with the panel 20px under it — 29 / √2 minus the 4px rounding ≈ 19 above
// the panel's top edge.
const ARROW_SIZE = 29;

/**
 * The bell in the top bar and its panel, for the signed-in person's feed
 * (GET /notifications: the company's shared feed, or the candidate's own).
 * Each section passes how its notification types look and read:
 *
 * - `looks`: type → { icon (lucide name or component), bg, fg }
 * - `actions`: type → the link under the notification, named after where it goes
 * - `emphasis`: type → a regex splitting the title into lead, bold part and tail
 * - `linkOf(n)`: where a notification goes (default: its own link)
 */
const NotificationsBell = ({ looks = {}, actions = {}, emphasis = {}, linkOf = ownLink }) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('all');
  const [notifs, setNotifs] = useState([]);
  // 'loading' until the first answer, 'error' while nothing could be loaded: the panel says so
  // instead of "You're all caught up".
  const [status, setStatus] = useState('loading');
  const loading = status === 'loading';
  const [place, setPlace] = useState(null);
  // Wide while anything unread is shown (the "N new" pill needs the room). It doesn't narrow
  // again while open, so marking things read doesn't make the panel jump.
  const [wide, setWide] = useState(false);
  const ref = useRef(null);
  const bellRef = useRef(null);
  const tabsRef = useSlidingThumb(open && place && tab);
  const location = useLocation();
  const navigate = useNavigate();

  const unread = notifs?.filter((n) => !n?.read)?.length;
  const shown = tab === 'unread' ? notifs.filter((n) => !n?.read) : notifs;

  const splitTitle = (n) => {
    const m = emphasis[n?.type]?.exec(n?.title || '');
    return m ? { lead: m[1], strong: m[2], tail: m[3] || '' } : { lead: n?.title || '', strong: '', tail: '' };
  };

  const load = useCallback(() => {
    apiClient
      .get('/notifications')
      .then(({ data }) => {
        setNotifs(Array.isArray(data) ? data : []);
        setStatus('ok');
      })
      .catch(() => setStatus((prev) => (prev === 'ok' ? 'ok' : 'error')));
  }, []);

  const retry = () => {
    setStatus('loading');
    load();
  };

  useEffect(() => {
    const onOutside = (e) => {
      if (ref?.current && !ref?.current?.contains(e?.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  // Escape closes the panel and puts focus back on the bell.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      bellRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // Unread notifications that arrive after the panel opened (the feed is re-read on
  // opening) widen it too, before the browser paints, so "Mark all as read" isn't cut off.
  useLayoutEffect(() => {
    if (open && unread > 0) setWide(true);
  }, [open, unread]);

  // The panel stays inside the window (the profile button's width depends on
  // the name) and its arrow points at the bell.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const fullWidth = wide ? PANEL_WIDTH : PANEL_WIDTH_ALL_READ;
    const measure = () => {
      const box = ref.current?.getBoundingClientRect();
      const bell = bellRef.current?.getBoundingClientRect();
      if (!box || !bell) return;
      const vw = document.documentElement.clientWidth;
      const gutter = vw < 640 ? 12 : 24;
      const width = Math.min(fullWidth, vw - 2 * gutter);
      // Centred under the bell (arrow in the middle), unless that would leave the window.
      const right = Math.min(bell.left + bell.width / 2 + width / 2, vw - gutter);
      const left = Math.max(gutter, right - width);
      // The arrow is placed inside the panel's 1px border.
      setPlace({ left: left - box.left, width, arrow: bell.left + bell.width / 2 - left - ARROW_SIZE / 2 - 1 });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open, wide]);

  // The header stays mounted between the section's pages (AppLayout): each page
  // change closes the list and re-reads the feed, as a fresh page load used to.
  useEffect(() => {
    setOpen(false);
    load();
  }, [location.pathname, load]);

  const toggle = () => {
    if (!open) {
      load();
      setTab('all');
      setWide(unread > 0);
    }
    setOpen((v) => !v);
  };

  const markAllRead = () => {
    setNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
    apiClient.patch('/notifications/read-all').catch(load);
  };

  const openNotification = (n) => {
    if (!n.read) {
      setNotifs((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      apiClient.patch(`/notifications/${n.id}/read`).catch(load);
    }
    const link = linkOf(n);
    if (link) navigate(link);
  };

  const tabClass = (on) => `ui-notif__tab ${on ? 'ui-notif__tab--on' : 'ui-notif__tab--off'} ${HEADER_FOCUS}`;

  return (
    <div className="ui-notif" ref={ref}>
      <button
        ref={bellRef}
        type="button"
        onClick={toggle}
        className={`ui-notif__bell ${headerTray(open)} ${open ? 'ui-notif__bell--open' : 'ui-notif__bell--closed'} ${HEADER_FOCUS}`}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? 'notif-panel' : undefined}
      >
        <Icon name="Bell" size={20} strokeWidth={1.9} />
        {unread > 0 && (
          // The ring matches the tray behind it, also when that lightens on hover or while open.
          <span
            aria-hidden="true"
            className={`ui-notif__badge ${open ? 'ui-notif__badge--open' : 'ui-notif__badge--closed'}`}
          >
            {unread}
          </span>
        )}
      </button>

      {open && place && (
        <div
          ref={closing}
          id="notif-panel"
          role="dialog"
          aria-labelledby="notif-title"
          style={{ left: place.left, width: place.width }}
          // drop-shadow (not box-shadow) follows the outline with the arrow, so the
          // panel reads as one bubble; the first one also shades the top edge.
          // It sits 10px below the bar (the arrow's tip on the bar's edge), so that shadow lands on the page.
          className="ui-notif__panel"
        >
          <span
            aria-hidden="true"
            style={{ left: place.arrow, top: -ARROW_SIZE / 2, width: ARROW_SIZE, height: ARROW_SIZE }}
            // Only the upper half (plus ~1px to hide the panel's border under it) is drawn,
            // so the lower half doesn't cover the panel's header.
            className="ui-notif__arrow"
          />

          <div className="ui-notif__head">
            <div className="ui-notif__title-row">
              <h2 id="notif-title" className="ui-notif__title">Notifications</h2>
              {unread > 0 && (
                <span className="ui-notif__new">
                  {unread} new
                </span>
              )}
              <button
                type="button"
                onClick={markAllRead}
                disabled={unread === 0}
                className={`ui-notif__read-all ${HEADER_FOCUS}`}
              >
                {/* On a phone the row has no room for the icon too. */}
                <Icon name="CheckCheck" size={15} strokeWidth={2.2} className="ui-notif__read-all-icon" />
                Mark all as read
              </button>
            </div>

            <div role="tablist" aria-label="Show" className="ui-notif__tabs" ref={tabsRef}>
              <button type="button" role="tab" aria-selected={tab === 'all'} onClick={() => setTab('all')} className={tabClass(tab === 'all')}>
                All<span className="ui-notif__tab-count">{loading ? '–' : notifs.length}</span>
              </button>
              <button type="button" role="tab" aria-selected={tab === 'unread'} onClick={() => setTab('unread')} className={tabClass(tab === 'unread')}>
                Unread<span className="ui-notif__tab-count">{loading ? '–' : unread}</span>
              </button>
            </div>
          </div>

          <div className="ui-notif__list">
            <ContentSwap
              id={status === 'error' ? 'failed' : tab}
              fallback={<Skeleton label="Loading notifications…" className="ui-notif__loading"><BoneRows rows={4} icon={36} end={0} h={84} /></Skeleton>}
            >
              {loading ? null : status === 'error' ? (
                <div className="ui-notif__empty" role="status">
                  <p className="ui-notif__empty-title">Couldn’t load notifications</p>
                  <p className="ui-notif__empty-text">
                    Check your connection and{' '}
                    <button type="button" className="ui-notif__retry" onClick={retry}>try again</button>.
                  </p>
                </div>
              ) : shown.length === 0 ? (
                <div className="ui-notif__empty">
                  <span aria-hidden="true" className="ui-notif__empty-icon">
                    <Icon name="Check" size={20} strokeWidth={2.6} />
                  </span>
                  <p className="ui-notif__empty-title">You’re all caught up</p>
                  <p className="ui-notif__empty-text">New notifications will show up here.</p>
                </div>
              ) : (
                groupByMonth(shown).map((g) => (
                  <section key={g.label} aria-label={g.label}>
                    <p className="ui-notif__month">
                      {g.label}
                    </p>
                    <ul className="ui-notif__items">
                      {g.items.map((n) => {
                        const look = looks[n?.type] || FALLBACK_LOOK;
                        const { lead, strong, tail } = splitTitle(n);
                        const time = relativeTime(n?.createdAt);
                        const action = linkOf(n) ? actions[n?.type] || 'Open' : null;
                        return (
                          <li key={n?.id} className={n?.read ? undefined : 'ui-notif__item--unread'}>
                            <button
                              type="button"
                              onClick={() => openNotification(n)}
                              aria-label={`${n?.read ? '' : 'Unread. '}${n?.title}. ${n?.description}, ${time}.${action ? ` ${action}` : ''}`}
                              className={`ui-notif__row ${n?.read ? 'ui-notif__row--read' : 'ui-notif__row--unread'}`}
                            >
                              {/* Icon and title side by side; the text below runs under both. */}
                              <span className="ui-notif__top">
                                <span
                                  aria-hidden="true"
                                  style={{ background: look.bg, color: look.fg }}
                                  className="ui-notif__icon"
                                >
                                  {typeof look.icon === 'string'
                                    ? <Icon name={look.icon} size={18} strokeWidth={2} />
                                    : React.createElement(look.icon, { size: 18, strokeWidth: 2 })}
                                </span>
                                <span className={`ui-notif__line ${n?.read ? 'ui-notif__line--read' : 'ui-notif__line--unread'}`}>
                                  {lead}
                                  {strong && <strong className="ui-notif__strong">{strong}</strong>}
                                  {tail}
                                </span>
                                {/* Only an unread title keeps room on the right for its dot; a read one runs on. */}
                                {!n?.read && (
                                  <span
                                    aria-hidden="true"
                                    className="ui-notif__unread-dot"
                                  />
                                )}
                              </span>
                              <span className="ui-notif__body">
                                <span className="ui-notif__desc">
                                  {n?.description}
                                  <span aria-hidden="true" className="ui-notif__dot-sep">·</span>
                                  <span className="ui-notif__time">{time}</span>
                                </span>
                                {action && (
                                  <span className="ui-notif__action">
                                    {action}
                                    <Icon name="ArrowRight" size={12} strokeWidth={2.4} />
                                  </span>
                                )}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))
              )}
            </ContentSwap>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationsBell;
