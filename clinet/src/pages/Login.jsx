import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import api from '../api/axios';
import Button from '../components/Button';
import Input from '../components/Input';
import ProgressButton from '../components/motion/ProgressButton';
import { setCredentials } from '../store/authSlice';

function Login() {
  const [mode, setMode] = useState('login'); // 'login' | 'forgot' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devCodeHint, setDevCodeHint] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter email and password.');
      setStatus('');
      return;
    }

    setLoading(true);
    setError('');
    setStatus('');
    try {
      const { data } = await api.post('/users/login', { email, password });
      dispatch(setCredentials({ token: data.token, user: data.user }));
      setStatus(`Welcome back, ${data.user.name}! Opening discovery...`);
      toast.success('Signed in successfully!');
      setTimeout(() => navigate('/discover'), 450);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reach backend server.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your account email.');
      return;
    }
    setLoading(true);
    setError('');
    setStatus('');
    try {
      const { data } = await api.post('/users/forgot-password', { email });
      setStatus(data.message);
      if (data.devResetCode) setDevCodeHint(data.devResetCode);
      setMode('reset');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (!email || !resetCode || !newPassword) {
      setError('Please fill email, reset code, and new password.');
      return;
    }
    setLoading(true);
    setError('');
    setStatus('');
    try {
      const { data } = await api.post('/users/reset-password', {
        email,
        code: resetCode,
        newPassword,
      });
      toast.success(data.message);
      setStatus(data.message);
      setDevCodeHint('');
      setPassword('');
      setMode('login');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-8rem)] bg-gradient-to-br from-[#F3E8EF]/50 via-white to-[#F3E8EF]/55 py-14 px-4 flex items-center justify-center">
      <div className="max-w-md w-full p-8 sm:p-9 bg-white rounded-3xl shadow-[0_20px_50px_-15px_rgba(41,32,43,0.14)] border border-[#F3E8EF]">
        <div className="text-center mb-7">
          <span className="inline-block px-3 py-1 rounded-full bg-[#F3E8EF] text-[#D96B88] text-[10px] font-bold uppercase tracking-wider">
            {mode === 'login' ? 'Welcome Back' : 'Account Recovery'}
          </span>
          <h1 className="font-display text-3xl font-bold text-[#29202B] mt-2">
            {mode === 'login'
              ? 'Sign in to Duoza'
              : mode === 'forgot'
              ? 'Forgot Password'
              : 'Reset Password'}
          </h1>
          <p className="text-xs text-[#29202B]/65 mt-1.5">
            {mode === 'login'
              ? 'Continue your conversations and discover new matches.'
              : mode === 'forgot'
              ? 'We will generate a 6-digit reset code for your email.'
              : 'Enter the 6-digit code and choose a new password.'}
          </p>
        </div>

        {mode === 'login' && (
          <form onSubmit={handleSubmit}>
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            <div className="flex justify-end mb-4 -mt-2">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStatus('');
                  setMode('forgot');
                }}
                className="text-xs font-semibold text-[#29202B] hover:text-[#D96B88] cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <ProgressButton
              type="submit"
              status={loading ? 'loading' : error ? 'error' : status ? 'success' : 'idle'}
              loadingLabel="Signing in..."
              successLabel="Welcome back!"
              errorLabel="Sign In"
              disabled={loading}
              className="w-full py-3.5 px-5 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-sm font-semibold shadow-[0_8px_20px_-8px_rgba(217,107,136,0.5)]"
            >
              Sign In
            </ProgressButton>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotSubmit}>
            <Input
              label="Registered Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <Button
              type="submit"
              label={loading ? 'Sending code...' : 'Send Reset Code'}
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-center text-xs font-semibold text-[#29202B]/70 mt-4 hover:text-[#D96B88] cursor-pointer"
            >
              &larr; Back to Sign In
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleResetSubmit}>
            {devCodeHint && (
              <div className="mb-4 p-3 rounded-2xl bg-[#F3E8EF]/70 border border-[#29202B]/30 text-xs text-[#29202B]">
                Local dev reset code: <strong className="text-[#29202B]">{devCodeHint}</strong>
              </div>
            )}
            <Input
              label="6-Digit Code"
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value)}
              placeholder="123456"
            />
            <Input
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 6 characters"
            />
            <Button
              type="submit"
              label={loading ? 'Updating...' : 'Reset Password'}
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-center text-xs font-semibold text-[#29202B]/70 mt-4 hover:text-[#D96B88] cursor-pointer"
            >
              &larr; Back to Sign In
            </button>
          </form>
        )}

        {error && (
          <p className="mt-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium text-center">
            {error}
          </p>
        )}
        {status && (
          <p className="mt-4 p-3 rounded-2xl bg-[#F3E8EF]/70 border border-[#29202B]/30 text-xs text-[#29202B] font-medium text-center">
            {status}
          </p>
        )}

        <p className="mt-6 text-xs text-[#29202B]/65 text-center">
          New to Duoza?{' '}
          <Link to="/signup" className="text-[#D96B88] font-semibold hover:underline">
            Create a free account
          </Link>
        </p>
      </div>
    </main>
  );
}

export default Login;
