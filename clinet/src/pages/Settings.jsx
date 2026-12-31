import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../api/axios';
import { unblockUserApi } from '../api/discoveryService';
import HoldToConfirmButton from '../components/motion/HoldToConfirmButton';
import ToggleSquash from '../components/motion/ToggleSquash';

function Settings() {
  const hasToken = Boolean(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [notifPrefs, setNotifPrefs] = useState({
    emailMatches: true,
    toastMessages: true,
    pushAlerts: false,
  });
  const [visibility, setVisibility] = useState({
    isProfileVisible: true,
    showAge: true,
    showCity: true,
    showEmail: false,
    showPhone: false,
    showOnlineStatus: true,
  });
  const [loading, setLoading] = useState(hasToken);

  useEffect(() => {
    if (!hasToken) return;
    let active = true;

    Promise.all([
      api.get('/users/profile'),
      api.get('/users/blocked').catch(() => ({ data: { blockedUsers: [] } })),
    ])
      .then(([profileRes, blockedRes]) => {
        if (!active) return;
        const u = profileRes.data?.user;
        setUser(u || null);
        if (u?.notificationPrefs) setNotifPrefs(u.notificationPrefs);
        if (u) {
          setVisibility({
            isProfileVisible: u.isProfileVisible !== false,
            showAge: u.showAge !== false,
            showCity: u.showCity !== false,
            showEmail: Boolean(u.showEmail),
            showPhone: Boolean(u.showPhone),
            showOnlineStatus: u.showOnlineStatus !== false,
          });
        }
        setBlockedUsers(blockedRes.data?.blockedUsers || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hasToken]);

  const handleToggleVisibility = async (key) => {
    const next = { ...visibility, [key]: !visibility[key] };
    setVisibility(next);
    try {
      await api.put('/users/profile', next);
      toast.success('Visibility setting saved');
    } catch {
      toast.error('Unable to update setting');
    }
  };

  const handleToggleNotif = async (key) => {
    const next = { ...notifPrefs, [key]: !notifPrefs[key] };
    setNotifPrefs(next);
    try {
      await api.put('/users/notifications', next);
      toast.success('Notification preference saved');
    } catch {
      toast.error('Unable to save preference');
    }
  };

  const handleUnblock = async (id) => {
    try {
      await unblockUserApi(id);
      setBlockedUsers((prev) => prev.filter((u) => u._id !== id));
      toast.info('User unblocked');
    } catch {
      toast.error('Failed to unblock user');
    }
  };

  const handleCancelPlan = async () => {
    try {
      const { data } = await api.post('/payments/cancel');
      setUser((prev) => ({ ...prev, ...data.user }));
      toast.info(data.message);
    } catch {
      toast.error('Unable to update subscription');
    }
  };

  if (!hasToken) {
    return (
      <main className="max-w-md mx-auto mt-16 px-4 text-center">
        <div className="p-8 bg-white rounded-3xl shadow-sm border border-[#F3E8EF]">
          <h1 className="font-display text-2xl font-bold text-[#29202B]">Sign in for Settings</h1>
          <Link
            to="/login"
            className="inline-block mt-5 px-6 py-2.5 rounded-full bg-[#D96B88] text-white text-sm font-semibold"
          >
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center mt-24">
        <div className="w-10 h-10 border-4 border-[#D96B88] border-t-transparent rounded-full animate-spin" />
        <p className="mt-3 text-sm text-[#29202B]/70">Loading settings...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#FFF9F6] py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#29202B]">
              Settings &amp; Safety
            </h1>
            <p className="text-sm text-[#29202B]/65">
              Control profile visibility, alerts, blocked accounts, and subscription billing.
            </p>
          </div>
          <Link
            to="/profile"
            className="px-5 py-2 rounded-full bg-white border border-[#F3E8EF] text-xs font-semibold text-[#29202B] hover:bg-[#F3E8EF]/50"
          >
            Edit Profile &rarr;
          </Link>
        </div>

        {/* Visibility Controls */}
        <section className="bg-white rounded-3xl border border-[#F3E8EF] p-6 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#29202B] mb-4">
            Profile Visibility &amp; Privacy
          </h2>
          <div className="grid sm:grid-cols-2 gap-3 text-sm text-[#29202B]">
            {[
              ['isProfileVisible', 'Appear in Discovery & Search'],
              ['showOnlineStatus', 'Show Active / Online Status'],
              ['showAge', 'Display Age on Profile'],
              ['showCity', 'Display City on Profile'],
              ['showEmail', 'Show Email on Public Profile'],
              ['showPhone', 'Show Phone on Public Profile'],
            ].map(([key, label]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FFF9F6] border border-[#F3E8EF]"
              >
                <span className="text-xs font-medium text-[#29202B]">{label}</span>
                <ToggleSquash
                  label={label}
                  checked={Boolean(visibility[key])}
                  onChange={() => handleToggleVisibility(key)}
                />
              </div>
            ))}
          </div>
        </section>

        {/* Notifications */}
        <section className="bg-white rounded-3xl border border-[#F3E8EF] p-6 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#29202B] mb-4">
            Notification Channels
          </h2>
          <div className="grid sm:grid-cols-3 gap-3 text-sm text-[#29202B]">
            {[
              ['emailMatches', 'Match Email Alerts'],
              ['toastMessages', 'In-App Toast Popups'],
              ['pushAlerts', 'Browser Push Alerts'],
            ].map(([key, label]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FFF9F6] border border-[#F3E8EF]"
              >
                <span className="text-xs font-medium text-[#29202B]">{label}</span>
                <ToggleSquash
                  label={label}
                  tone="plum"
                  checked={Boolean(notifPrefs[key])}
                  onChange={() => handleToggleNotif(key)}
                />
              </div>
            ))}
          </div>
        </section>

        {/* Subscription Management */}
        <section className="bg-white rounded-3xl border border-[#F3E8EF] p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#29202B]">
              Subscription Management
            </h2>
            <p className="text-xs text-[#29202B]/70 mt-1">
              Current Plan:{' '}
              <strong className="text-[#D96B88] uppercase">
                {user?.isPremium ? user.plan : 'Free'}
              </strong>
              {user?.premiumUntil
                ? ` • Renews/Ends ${new Date(user.premiumUntil).toLocaleDateString()}`
                : ''}
            </p>
          </div>
          <div className="flex gap-2.5">
            <Link
              to="/pricing"
              className="px-5 py-2.5 rounded-full bg-[#D96B88] text-white text-xs font-semibold"
            >
              {user?.isPremium ? 'Change Plan' : 'Upgrade Plan'}
            </Link>
            {user?.isPremium && (
              <HoldToConfirmButton
                onConfirm={handleCancelPlan}
                title="Hold to cancel subscription"
                className="px-4 py-2.5 rounded-full border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50"
              >
                Cancel Subscription
              </HoldToConfirmButton>
            )}
          </div>
        </section>

        {/* Blocked Users */}
        <section className="bg-white rounded-3xl border border-[#F3E8EF] p-6 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#29202B] mb-3">
            Blocked Accounts ({blockedUsers.length})
          </h2>
          {blockedUsers.length === 0 ? (
            <p className="text-xs text-[#29202B]/60">
              You have not blocked any users.
            </p>
          ) : (
            <div className="space-y-2">
              {blockedUsers.map((b) => (
                <div
                  key={b._id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#F3E8EF]/25 border border-[#F3E8EF]"
                >
                  <span className="text-sm font-medium text-[#29202B]">
                    {b.name} {b.city ? `• ${b.city}` : ''}
                  </span>
                  <HoldToConfirmButton
                    durationMs={850}
                    ringColor="#29202B"
                    title="Hold to unblock"
                    onConfirm={() => handleUnblock(b._id)}
                    className="px-4 py-1.5 rounded-full bg-white border border-[#F3E8EF] text-xs font-semibold text-[#29202B] hover:bg-[#FFF9F6]"
                  >
                    Unblock
                  </HoldToConfirmButton>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default Settings;
