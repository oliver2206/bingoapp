import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, UserPlus } from 'lucide-react';

interface AdminLoginProps {
  onLoginSuccess: (token: string, username: string) => void;
  onBackToCards: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  onLoginSuccess,
  onBackToCards,
}) => {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data: { setupRequired?: boolean }) => {
        if (!active) return;
        setSetupRequired(Boolean(data.setupRequired));
        setLoadingStatus(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim();

    if (!cleanUser || !password) {
      setError('Please enter both username and password.');
      return;
    }

    if (setupRequired) {
      if (cleanUser.length < 2) {
        setError('Username must be at least 2 characters.');
        return;
      }
      if (password.length < 4) {
        setError('Password must be at least 4 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    setError(null);

    try {
      const endpoint = setupRequired ? '/api/auth/setup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUser, password }),
      });
      const data = (await res.json()) as { token?: string; username?: string; error?: string };

      if (!res.ok || !data.token) {
        setError(data.error ?? 'Authentication failed.');
        setSubmitting(false);
        return;
      }

      onLoginSuccess(data.token, data.username ?? cleanUser);
    } catch {
      setError('Unable to reach the server. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className="py-8 sm:py-12 flex flex-col items-center justify-center">
      <div className="w-full max-w-md bg-white border border-stone-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-6 py-5 border-b border-stone-200 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0F5132]/10 text-[#0F5132] flex items-center justify-center shrink-0">
            {setupRequired ? (
              <UserPlus className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Lock className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-stone-900 leading-tight">
              {setupRequired ? 'Set Up Admin Login' : 'Admin Panel Login'}
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              {setupRequired
                ? 'Create your admin username and password to protect the 1–75 caller board'
                : 'Sign in to access the 1–75 clickable box and manage Bingo cards'}
            </p>
          </div>
        </div>

        {loadingStatus ? (
          <div className="p-8 text-center text-xs text-stone-500">
            Checking admin status...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label
                htmlFor="admin-username"
                className="block text-xs font-semibold text-stone-700 mb-1.5"
              >
                Admin Username
              </label>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter admin username"
                className="w-full h-11 px-3 text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#0F5132] focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-stone-700 mb-1.5"
              >
                {setupRequired ? 'Create Password' : 'Password'}
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={setupRequired ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={setupRequired ? 'At least 4 characters' : 'Enter password'}
                  className="w-full h-11 pl-3 pr-10 text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#0F5132] focus:bg-white transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="w-9 h-9 rounded-md flex items-center justify-center text-stone-400 hover:text-stone-700 absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {setupRequired && (
              <div>
                <label
                  htmlFor="admin-password-confirm"
                  className="block text-xs font-semibold text-stone-700 mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="admin-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Re-enter password"
                  className="w-full h-11 px-3 text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#0F5132] focus:bg-white transition-colors"
                />
              </div>
            )}

            {error && (
              <p className="text-xs font-semibold text-red-600" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-lg text-sm font-semibold bg-[#0F5132] text-white hover:bg-[#0B3D26] disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
            >
              {submitting
                ? 'Signing In...'
                : setupRequired
                ? 'Save Admin Login & Enter'
                : 'Sign In to Admin Panel'}
            </button>

            <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2 text-xs text-stone-500">
              <span>Protected server session</span>
              <button
                type="button"
                onClick={onBackToCards}
                className="inline-flex items-center gap-1 font-semibold text-[#0F5132] hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back to Home Cards</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
