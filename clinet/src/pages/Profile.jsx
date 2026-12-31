import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import api from '../api/axios';
import Input from '../components/Input';
import ProgressButton from '../components/motion/ProgressButton';
import ToggleSquash from '../components/motion/ToggleSquash';
import { logoutUser, setProfileData } from '../store/authSlice';

function Profile() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const hasToken = Boolean(localStorage.getItem('token'));

  const [form, setForm] = useState({
    name: '',
    bio: '',
    age: '',
    gender: '',
    city: '',
    profession: '',
    interests: '',
    phone: '',
    showEmail: false,
    showPhone: false,
    showAge: true,
    showCity: true,
    isProfileVisible: true,
  });
  const [email, setEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [completion, setCompletion] = useState(0);
  const [analytics, setAnalytics] = useState(null);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState('none');
  const [verifyCode, setVerifyCode] = useState('');
  const [devCodeHint, setDevCodeHint] = useState('');
  const [showEmailVerifyBox, setShowEmailVerifyBox] = useState(false);

  const [loading, setLoading] = useState(hasToken);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const hydrateUser = useCallback(
    (payload) => {
      const { user, completionPercentage } = payload;
      setEmail(user.email || '');
      setAvatarUrl(user.avatarUrl || '');
      setCompletion(completionPercentage || 0);
      setIsEmailVerified(Boolean(user.isEmailVerified));
      setVerificationStatus(user.verificationStatus || (user.isVerified ? 'verified' : 'none'));
      setForm({
        name: user.name || '',
        bio: user.bio || '',
        age: user.age ? String(user.age) : '',
        gender: user.gender || '',
        city: user.city || '',
        profession: user.profession || '',
        interests: (user.interests || []).join(', '),
        phone: user.phone || '',
        showEmail: Boolean(user.showEmail),
        showPhone: Boolean(user.showPhone),
        showAge: user.showAge !== false,
        showCity: user.showCity !== false,
        isProfileVisible: user.isProfileVisible !== false,
      });
      dispatch(setProfileData({ user, completionPercentage }));
    },
    [dispatch]
  );

  useEffect(() => {
    if (!hasToken) return;
    let active = true;

    Promise.all([
      api.get('/users/profile'),
      api.get('/users/analytics').catch(() => ({ data: { analytics: null } })),
    ])
      .then(([profileRes, analyticsRes]) => {
        if (!active) return;
        hydrateUser(profileRes.data);
        setAnalytics(analyticsRes.data?.analytics || null);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hasToken, hydrateUser]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');

    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, v));
      if (photoFile) data.append('avatar', photoFile);

      const { data: resData } = await api.put('/users/profile', data);
      hydrateUser(resData);
      setPhotoFile(null);
      setMsg('Profile updated successfully!');
      toast.success('Profile updated!');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleRequestProfileVerification = async () => {
    try {
      const { data } = await api.post('/users/verify-profile');
      setVerificationStatus(data.verificationStatus);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification request failed.');
    }
  };

  const handleSendEmailCode = async () => {
    try {
      const { data } = await api.post('/users/verify-email/send', { email });
      if (data.devVerificationCode) setDevCodeHint(data.devVerificationCode);
      setShowEmailVerifyBox(true);
      toast.info(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send code.');
    }
  };

  const handleConfirmEmailCode = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/users/verify-email/confirm', {
        email,
        code: verifyCode,
      });
      setIsEmailVerified(true);
      setShowEmailVerifyBox(false);
      if (typeof data.completionPercentage === 'number') {
        setCompletion(data.completionPercentage);
      }
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid code.');
    }
  };

  const handleLogout = () => {
    dispatch(logoutUser());
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center mt-24">
        <div className="w-10 h-10 border-4 border-[#D96B88] border-t-transparent rounded-full animate-spin" />
        <p className="mt-3 text-sm text-[#29202B]/70 font-medium">Loading profile...</p>
      </div>
    );
  }

  if (!hasToken) {
    return (
      <main className="max-w-md mx-auto mt-16 px-4 text-center">
        <div className="p-8 bg-white rounded-3xl shadow-sm border border-[#F3E8EF]">
          <h1 className="font-display text-2xl font-bold text-[#29202B]">Sign in required</h1>
          <p className="text-sm text-[#29202B]/65 mt-2">
            Login first to view and customize your profile.
          </p>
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

  const tags = form.interests
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <main className="min-h-screen bg-[#FFF9F6] py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Completion & Analytics Header */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E9DCE5] p-6 shadow-[0_12px_32px_-20px_rgba(41,32,43,0.14)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D96B88]">
                Profile Completion
              </span>
              <span className="font-display text-xl font-bold text-[#29202B]">
                {completion}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#F3E8EF] overflow-hidden mt-3">
              <div
                className="h-full rounded-full bg-[#D96B88] transition-all duration-500"
                style={{ width: `${completion}%` }}
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                  isEmailVerified
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-[#F3E8EF] text-[#D96B88]'
                }`}
              >
                {isEmailVerified ? 'Email Verified' : 'Email Unverified'}
              </span>
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                  verificationStatus === 'verified'
                    ? 'bg-[#F3E8EF] text-[#29202B]'
                    : 'bg-slate-100 text-[#29202B]/75'
                }`}
              >
                {verificationStatus === 'verified'
                  ? 'Verified Badge Active'
                  : verificationStatus === 'pending'
                  ? 'Verification Pending'
                  : 'Profile Not Verified'}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {!isEmailVerified && (
                <button
                  type="button"
                  onClick={handleSendEmailCode}
                  className="px-3.5 py-1.5 rounded-full bg-[#F3E8EF] text-[#D96B88] text-xs font-semibold hover:bg-[#D96B88] hover:text-white transition cursor-pointer"
                >
                  Verify Email
                </button>
              )}
              {verificationStatus !== 'verified' && verificationStatus !== 'pending' && (
                <button
                  type="button"
                  onClick={handleRequestProfileVerification}
                  className="px-3.5 py-1.5 rounded-full bg-[#F3E8EF] text-[#29202B] text-xs font-semibold hover:bg-[#29202B] hover:text-white transition cursor-pointer"
                >
                  Request Verified Badge
                </button>
              )}
            </div>

            {showEmailVerifyBox && !isEmailVerified && (
              <form onSubmit={handleConfirmEmailCode} className="mt-4 pt-4 border-t border-[#F3E8EF] space-y-2">
                {devCodeHint && (
                  <p className="text-[11px] text-[#29202B] font-medium">
                    Dev code: <strong>{devCodeHint}</strong>
                  </p>
                )}
                <div className="flex gap-2">
                  <input
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="flex-1 px-3 py-1.5 border border-[#F3E8EF] rounded-full text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-full bg-[#D96B88] text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirm
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#F3E8EF] p-6 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#29202B]">
                  Connection Insights
                </h2>
                <p className="text-xs text-[#706472]">See how your profile is connecting with people</p>
              </div>
              <Link
                to="/settings"
                className="px-4 py-1.5 rounded-full bg-[#F3E8EF] text-[#56344F] text-xs font-semibold hover:bg-[#56344F] hover:text-white transition"
              >
                Privacy &amp; Settings
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3.5 rounded-2xl bg-[#F3E8EF]/50">
                <p className="font-display text-2xl font-bold text-[#D96B88]">
                  {analytics?.profileViews ?? 0}
                </p>
                <p className="text-[11px] text-[#29202B]/70 mt-0.5">Profile Views</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F3E8EF]/60">
                <p className="font-display text-2xl font-bold text-[#29202B]">
                  {analytics?.likesReceived ?? 0}
                </p>
                <p className="text-[11px] text-[#29202B]/70 mt-0.5">Likes Received</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F3E8EF]/50">
                <p className="font-display text-2xl font-bold text-[#D96B88]">
                  {analytics?.superLikesReceived ?? 0}
                </p>
                <p className="text-[11px] text-[#29202B]/70 mt-0.5">Super Likes</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F3E8EF]/60">
                <p className="font-display text-2xl font-bold text-[#29202B]">
                  {analytics?.totalMatches ?? 0}
                </p>
                <p className="text-[11px] text-[#29202B]/70 mt-0.5">Matches</p>
              </div>
            </div>
          </div>
        </section>

        {/* Edit Profile Form */}
        <section className="p-7 sm:p-9 bg-white rounded-3xl shadow-sm border border-[#F3E8EF]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#29202B]">
                My Profile
              </h1>
              <p className="text-xs text-[#29202B]/60 mt-0.5">{email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-full border border-[#F3E8EF] text-xs font-semibold text-[#D96B88] hover:bg-[#F3E8EF]/50 cursor-pointer"
            >
              Logout
            </button>
          </div>

          <form onSubmit={handleSave}>
            <div className="flex flex-col items-center mb-6">
              {preview || avatarUrl ? (
                <img
                  src={preview || avatarUrl}
                  alt="Avatar"
                  className="w-28 h-28 rounded-full object-cover object-top border-4 border-[#F3E8EF] shadow-md"
                />
              ) : (
                <div className="w-28 h-28 rounded-full bg-gradient-to-br from-[#F3E8EF] to-[#F3E8EF] text-[#29202B] font-display font-bold text-3xl flex items-center justify-center border-2 border-white shadow-md">
                  {(form.name || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <label className="mt-3 px-4 py-1.5 rounded-full bg-[#F3E8EF]/70 text-[#29202B] text-xs font-semibold cursor-pointer hover:bg-[#F3E8EF] transition">
                Change Profile Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
              />
              <Input
                label="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Mumbai, Delhi, Bengaluru..."
              />
            </div>

            <Input
              label="Profession"
              value={form.profession}
              onChange={(e) => setForm({ ...form, profession: e.target.value })}
              placeholder="Designer, Software Engineer, Architect..."
            />

            <div className="mb-4 text-left">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#29202B]/75 mb-1.5">
                Bio
              </label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Tell others what makes you smile..."
                className="w-full px-4 py-2.5 border border-[#F3E8EF] rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B88]/35 focus:border-[#D96B88]"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <Input
                label="Age"
                type="number"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                placeholder="24"
              />
              <div className="mb-4 text-left">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#29202B]/75 mb-1.5">
                  Gender
                </label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full px-4 py-2.5 border border-[#F3E8EF] rounded-2xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D96B88]/35"
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <Input
                label="Phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98765 43210"
              />
            </div>

            <Input
              label="Interests (comma separated)"
              value={form.interests}
              onChange={(e) => setForm({ ...form, interests: e.target.value })}
              placeholder="Travel, Coffee, Music, Design"
            />

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full bg-[#F3E8EF] text-[#D96B88] text-xs font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3 mb-6 p-4 rounded-2xl bg-[#FFF9F6] border border-[#E9DCE5] text-xs text-[#29202B]">
              {[
                ['isProfileVisible', 'Show my profile in Discovery & Search'],
                ['showAge', 'Show Age publicly'],
                ['showCity', 'Show City publicly'],
                ['showEmail', 'Show Email on Public Profile'],
                ['showPhone', 'Show Phone on Public Profile'],
              ].map(([key, label]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#E9DCE5]"
                >
                  <span className="font-medium text-[#29202B]">{label}</span>
                  <ToggleSquash
                    label={label}
                    checked={Boolean(form[key])}
                    onChange={() => setForm((prev) => ({ ...prev, [key]: !prev[key] }))}
                  />
                </div>
              ))}
            </div>

            <ProgressButton
              type="submit"
              status={saving ? 'loading' : 'idle'}
              loadingLabel="Saving Changes..."
              className="w-full py-3.5 rounded-2xl bg-[#D96B88] hover:bg-[#C55774] text-white text-sm font-semibold shadow-[0_12px_28px_-10px_rgba(217,107,136,0.45)]"
            >
              Save Profile
            </ProgressButton>
          </form>

          {error && <p className="mt-3 text-xs text-rose-600 font-medium">{error}</p>}
          {msg && <p className="mt-3 text-xs text-emerald-700 font-medium">{msg}</p>}
        </section>
      </div>
    </main>
  );
}

export default Profile;
