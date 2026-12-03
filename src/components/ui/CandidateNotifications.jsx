import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import apiClient from '../../lib/apiClient';

// Same wording as the company bell.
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

const BellIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
  </svg>
);

const UnlockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" width="15" height="15">
    <rect x="3" y="11" width="18" height="11" rx="2"/>
    <path d="M7 11V7a5 5 0 0 1 9.9-1"/>
  </svg>
);

const StarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" width="15" height="15">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>
);

/** The candidate's own notifications from the backend (GET /notifications), e.g. "Company unlocked your profile". */
const CandidateNotifications = () => {
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const ref = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const load = useCallback(() => {
    apiClient
      .get('/notifications')
      .then(({ data }) => setNotifs(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const unread = notifs.filter(n => !n.read).length;

  useEffect(() => {
    const onOutside = e => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  // Closed and refreshed on every page change, like the company bell.
  useEffect(() => {
    setOpen(false);
    load();
  }, [location.pathname, load]);

  const markAllRead = () => {
    setNotifs((list) => list.map((n) => ({ ...n, read: true })));
    apiClient.patch('/notifications/read-all').catch(load);
  };

  const openNotification = (n) => {
    if (!n.read) {
      setNotifs((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      apiClient.patch(`/notifications/${n.id}/read`).catch(load);
    }
    if (n.link) {
      setOpen(false);
      navigate(n.link);
    }
  };

  return (
    <div className="cn-root" ref={ref}>
      <button
        className={`cn-trigger${open ? ' open' : ''}`}
        onClick={() => setOpen(v => !v)}
        aria-label="Notifications"
        aria-expanded={open}
      >
        <BellIcon />
        {unread > 0 && <span className="cn-badge">{unread}</span>}
      </button>

      {open && (
        <div className="cn-menu" role="dialog" aria-label="Notifications">
          <div className="cn-head">
            <span className="cn-title">Notifications</span>
            {unread > 0 && (
              <button className="cn-mark-all" onClick={markAllRead}>
                Mark all as read
              </button>
            )}
          </div>

          <div className="cn-list">
            {notifs.length === 0 ? (
              <div className="cn-empty">No new notifications.</div>
            ) : (
              notifs.map(n => (
                <div
                  key={n.id}
                  className={`cn-item${n.read ? ' cn-read' : ''}`}
                  onClick={() => openNotification(n)}
                >
                  <div className={`cn-icon cn-icon-${n.type}`}>
                    {n.type === 'unlock' ? <UnlockIcon /> : <StarIcon />}
                  </div>
                  <div className="cn-body">
                    <b>{n.title}</b>
                    <span>{n.description}</span>
                    <time dateTime={n.createdAt}>{relativeTime(n.createdAt)}</time>
                  </div>
                  {!n.read && <div className="cn-dot" />}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidateNotifications;
