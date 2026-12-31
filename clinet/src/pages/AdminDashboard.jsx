import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../api/axios';

function getTokenRole() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.role || 'user';
  } catch {
    return null;
  }
}

function AdminDashboard() {
  const [role, setRole] = useState(() => getTokenRole());
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(() => getTokenRole() === 'admin');
  const [error, setError] = useState(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const fetchAdminData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [statsRes, usersRes, reportsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/reports').catch(() => ({ data: { reports: [] } })),
      ]);
      setStats(statsRes.data.stats);
      setUsers(usersRes.data.users || []);
      setReports(reportsRes.data?.reports || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Admin access denied.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (role !== 'admin') return;
    let active = true;

    Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/users'),
      api.get('/admin/reports').catch(() => ({ data: { reports: [] } })),
    ])
      .then(([statsRes, usersRes, reportsRes]) => {
        if (!active) return;
        setStats(statsRes.data.stats);
        setUsers(usersRes.data.users || []);
        setReports(reportsRes.data?.reports || []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Admin access denied.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [role]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    try {
      setError(null);
      const { data } = await api.post('/users/login', { email, password });
      if (data.user?.role !== 'admin') {
        setError('This account does not have admin privileges.');
        return;
      }
      localStorage.setItem('token', data.token);
      window.dispatchEvent(new Event('auth-changed'));
      setRole('admin');
      await fetchAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Admin login failed.');
    }
  };

  const handleVerificationDecision = async (userId, status) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/verify`, { status });
      setUsers((prev) =>
        prev.map((u) =>
          u._id === userId
            ? {
                ...u,
                isVerified: data.user.isVerified,
                verificationStatus: data.user.verificationStatus,
              }
            : u
        )
      );
      toast.success(data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update verification.');
    }
  };

  const handleToggleBlock = async (userId) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/block`);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, isBlocked: data.user.isBlocked } : u))
      );
      toast.info(data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update user status.');
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      await api.delete(`/admin/users/${userId}`);
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      toast.success('User deleted.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to delete user.');
    }
  };

  const handleUpdateReport = async (reportId, status) => {
    try {
      const { data } = await api.patch(`/admin/reports/${reportId}`, { status });
      setReports((prev) => prev.map((r) => (r._id === reportId ? data.report : r)));
      toast.success(`Report marked ${status}`);
    } catch {
      toast.error('Failed to update report.');
    }
  };

  if (role !== 'admin') {
    return (
      <main className="max-w-md mx-auto mt-14 px-4">
        <div className="bg-white border border-[#F3E8EF] rounded-3xl p-8 shadow-sm">
          <span className="inline-block px-3 py-1 rounded-full bg-[#F3E8EF] text-[#29202B] text-[10px] font-bold uppercase tracking-wider">
            Restricted Portal
          </span>
          <h1 className="font-display text-2xl font-bold text-[#29202B] mt-2">
            Admin Portal Login
          </h1>
          <p className="text-xs text-[#29202B]/65 mt-1">
            Only accounts with <code className="text-[#D96B88]">role: &apos;admin&apos;</code>{' '}
            can access moderation tools.
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin Email (e.g. admin@mernapp.com)"
              required
              className="w-full px-4 py-2.5 border border-[#F3E8EF] rounded-full text-sm"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
              className="w-full px-4 py-2.5 border border-[#F3E8EF] rounded-full text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#D96B88] text-white font-semibold text-sm cursor-pointer"
            >
              Sign in as Admin
            </button>
          </form>

          <Link
            to="/"
            className="block text-center text-xs text-[#29202B]/60 hover:text-[#D96B88] mt-4"
          >
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  const pendingVerifications = users.filter((u) => u.verificationStatus === 'pending');

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#F3E8EF]/35 via-white to-[#F3E8EF]/35 py-10 px-4">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#29202B]">
              Admin Control &amp; Moderation
            </h1>
            <p className="text-sm text-[#29202B]/65">
              Platform analytics, profile verification approvals, reports queue, and user safety.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchAdminData}
            className="px-5 py-2.5 rounded-full bg-[#F3E8EF] text-[#29202B] text-xs font-semibold hover:bg-[#F3E8EF] hover:text-[#D96B88] transition cursor-pointer self-start"
          >
            Refresh Stats
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        {stats && (
          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              ['Total Users', stats.totalUsers, 'text-[#29202B]'],
              ['Matches', stats.totalMatches, 'text-[#D96B88]'],
              ['Messages', stats.totalMessages, 'text-[#29202B]'],
              ['Premium', stats.premiumUsers || 0, 'text-amber-600'],
              ['Pending Verify', stats.pendingVerifications || 0, 'text-indigo-600'],
              ['Open Reports', stats.openReports || 0, 'text-rose-600'],
            ].map(([label, val, color]) => (
              <div
                key={label}
                className="bg-white border border-[#F3E8EF] rounded-3xl p-4 shadow-xs text-center"
              >
                <p className="text-[11px] text-[#29202B]/60 font-medium">{label}</p>
                <p className={`font-display text-2xl font-bold mt-1 ${color}`}>{val}</p>
              </div>
            ))}
          </section>
        )}

        {/* Verification Approval Queue */}
        {pendingVerifications.length > 0 && (
          <section className="bg-white border border-[#F3E8EF] rounded-3xl p-6 shadow-xs">
            <h2 className="font-display text-xl font-bold text-[#29202B] mb-4">
              Verification Approval Queue ({pendingVerifications.length})
            </h2>
            <div className="space-y-3">
              {pendingVerifications.map((u) => (
                <div
                  key={u._id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F3E8EF]/35 border border-[#F3E8EF]"
                >
                  <div>
                    <p className="font-semibold text-sm text-[#29202B]">
                      {u.name} ({u.email})
                    </p>
                    <p className="text-xs text-[#29202B]/60">
                      {u.city || 'No city'} • Requested verification
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleVerificationDecision(u._id, 'verified')}
                      className="px-4 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerificationDecision(u._id, 'rejected')}
                      className="px-4 py-1.5 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Reports Queue */}
        <section className="bg-white border border-[#F3E8EF] rounded-3xl p-6 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#29202B] mb-4">
            User Safety Reports ({reports.length})
          </h2>
          {reports.length === 0 ? (
            <p className="text-xs text-[#29202B]/60">No user reports submitted.</p>
          ) : (
            <div className="space-y-3">
              {reports.map((r) => (
                <div
                  key={r._id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F3E8EF]/25 border border-[#F3E8EF]"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#29202B]">
                      Reported: {r.reportedUserId?.name || 'User'} —{' '}
                      <span className="text-[#D96B88]">{r.reason}</span>
                    </p>
                    <p className="text-xs text-[#29202B]/65">
                      By {r.reporterId?.name || 'User'} • Status:{' '}
                      <strong className="uppercase">{r.status}</strong>
                      {r.details ? ` • "${r.details}"` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {r.reportedUserId?._id && !r.reportedUserId?.isBlocked && (
                      <button
                        type="button"
                        onClick={() => handleToggleBlock(r.reportedUserId._id)}
                        className="px-3.5 py-1.5 rounded-full bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Block User
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleUpdateReport(r._id, 'reviewed')}
                      className="px-3.5 py-1.5 rounded-full bg-[#F3E8EF] text-[#29202B] text-xs font-semibold cursor-pointer"
                    >
                      Mark Reviewed
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateReport(r._id, 'dismissed')}
                      className="px-3.5 py-1.5 rounded-full bg-slate-100 text-[#29202B] text-xs font-semibold cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* User Management Table */}
        <section className="bg-white border border-[#F3E8EF] rounded-3xl shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-[#F3E8EF]">
            <h2 className="font-display text-xl font-bold text-[#29202B]">
              User Management
            </h2>
          </div>

          {loading ? (
            <p className="p-6 text-sm text-[#29202B]/65">Loading users...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F3E8EF]/40 text-xs uppercase text-[#29202B]/70 border-b border-[#F3E8EF]">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Email</th>
                    <th className="px-5 py-3">Verification</th>
                    <th className="px-5 py-3">Plan</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3E8EF]/60">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-[#F3E8EF]/15">
                      <td className="px-5 py-3 font-medium text-[#29202B]">{u.name}</td>
                      <td className="px-5 py-3 text-[#29202B]/75 text-xs">{u.email}</td>
                      <td className="px-5 py-3 text-xs">
                        {u.isVerified ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F3E8EF] text-[#29202B] font-semibold">
                            Verified
                          </span>
                        ) : (
                          <span className="text-[#29202B]/55">
                            {u.verificationStatus || 'none'}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-xs uppercase font-semibold text-[#D96B88]">
                        {u.isPremium ? u.plan : 'free'}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                            u.isBlocked
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {u.isBlocked ? 'Blocked' : 'Active'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right space-x-2">
                        {u.role !== 'admin' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleBlock(u._id)}
                              className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 hover:bg-amber-100 cursor-pointer"
                            >
                              {u.isBlocked ? 'Unblock' : 'Block'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u._id)}
                              className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default AdminDashboard;
