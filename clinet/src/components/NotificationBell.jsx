import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
import api from '../api/axios';
import OriginAwareMenu from './motion/OriginAwareMenu';
import ToggleSquash from './motion/ToggleSquash';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

function getCurrentUserId(token) {
  try {
    if (!token) return null;
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.id || null;
  } catch {
    return null;
  }
}

function NotificationBell({ dark = false }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const myId = getCurrentUserId(token);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [prefs, setPrefs] = useState({
    emailMatches: true,
    toastMessages: true,
    pushAlerts: false,
  });

  const prefsRef = useRef(prefs);
  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  useEffect(() => {
    const syncAuth = () => setToken(localStorage.getItem('token'));
    window.addEventListener('auth-changed', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('auth-changed', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  useEffect(() => {
    if (!token || !myId) return;
    let active = true;

    api
      .get('/notifications')
      .then(({ data }) => {
        if (!active) return;
        setItems(data.notifications || []);
        setUnread(data.unreadCount || 0);
        if (data.notificationPrefs) setPrefs(data.notificationPrefs);
      })
      .catch(() => {});

    const socket = io(SOCKET_URL, { auth: { token } });

    const joinUser = () => socket.emit('joinUserRoom', myId);
    socket.on('connect', joinUser);
    if (socket.connected) joinUser();

    socket.on('newNotification', ({ userId, notification }) => {
      if (userId !== myId || !notification) return;
      setItems((prev) => [notification, ...prev]);
      setUnread((prev) => prev + 1);
      toast.info(notification.text);
    });

    socket.on('newMessageAlert', (payload) => {
      if (!payload || payload.senderId === myId) return;
      const inSameRoom = window.location.pathname === `/chat/${payload.matchId}`;
      if (!inSameRoom && prefsRef.current.toastMessages) {
        toast.info(`${payload.senderName || 'New message'}: ${payload.text || ''}`);
      }
    });

    return () => {
      active = false;
      socket.disconnect();
    };
  }, [token, myId]);

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setUnread(0);
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      toast.error('Could not mark notifications read');
    }
  };

  const handleTogglePref = async (key) => {
    const nextPrefs = { ...prefs, [key]: !prefs[key] };
    setPrefs(nextPrefs);

    if (
      key === 'pushAlerts' &&
      nextPrefs.pushAlerts &&
      'Notification' in window &&
      window.Notification.permission === 'default'
    ) {
      await window.Notification.requestPermission();
    }

    try {
      await api.put('/users/notifications', nextPrefs);
      toast.success('Notification preferences updated');
    } catch {
      toast.error('Failed to save notification settings');
    }
  };

  if (!token) return null;

  return (
    <OriginAwareMenu
      open={open}
      onClose={() => setOpen(false)}
      align="right"
      menuClassName="w-80"
      trigger={
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Notifications"
          className={`relative p-2 rounded-full transition cursor-pointer ${
            dark
              ? 'text-[#FFF9F6]/80 hover:bg-white/10 hover:text-[#E3C3B0]'
              : 'text-[#29202B]/75 hover:bg-[#FFF9F6] hover:text-[#D96B88]'
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
            />
          </svg>
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D96B88] text-white text-[10px] font-bold flex items-center justify-center">
              {unread}
            </span>
          )}
        </button>
      }
    >
      <div className="bg-white border border-[#F3E8EF] rounded-3xl shadow-[0_20px_50px_-16px_rgba(41,32,43,0.24)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#F3E8EF] flex items-center justify-between bg-[#FFF9F6]">
            <span className="font-display text-sm font-bold text-[#29202B]">
              Notifications
            </span>
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="text-xs font-semibold text-[#D96B88] hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-[#F3E8EF]/60">
            {items.length === 0 ? (
              <p className="p-5 text-xs text-[#706472] text-center">
                No notifications yet.
              </p>
            ) : (
              items.map((n) => (
                <div
                  key={n._id}
                  className={`px-4 py-3 text-xs ${
                    n.isRead
                      ? 'bg-white text-[#706472]'
                      : 'bg-[#FFF9F6]/80 text-[#29202B] font-medium'
                  }`}
                >
                  <p>{n.text}</p>
                </div>
              ))
            )}
          </div>

          <div className="px-4 py-3 border-t border-[#F3E8EF] bg-[#FFF9F6]/50 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-[#29202B]">Preferences</p>
              <Link
                to="/settings"
                onClick={() => setOpen(false)}
                className="text-[11px] font-semibold text-[#29202B] hover:text-[#D96B88] hover:underline"
              >
                All Settings &rarr;
              </Link>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#29202B]/80">Match Email Alerts</span>
              <ToggleSquash
                label="Match Email Alerts"
                checked={prefs.emailMatches}
                onChange={() => handleTogglePref('emailMatches')}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#29202B]/80">In-App Message Toasts</span>
              <ToggleSquash
                label="In-App Message Toasts"
                checked={prefs.toastMessages}
                onChange={() => handleTogglePref('toastMessages')}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#29202B]/80">Browser Push Alerts</span>
              <ToggleSquash
                label="Browser Push Alerts"
                tone="plum"
                checked={prefs.pushAlerts}
                onChange={() => handleTogglePref('pushAlerts')}
              />
            </div>
          </div>
      </div>
    </OriginAwareMenu>
  );
}

export default NotificationBell;
