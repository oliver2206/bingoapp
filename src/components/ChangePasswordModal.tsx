import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';

interface ChangePasswordModalProps {
  currentUsername: string;
  adminToken: string;
  onUpdated: (newToken: string, newUsername: string) => void;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  currentUsername,
  adminToken,
  onUpdated,
  onClose,
}) => {
  const [username, setUsername] = useState(currentUsername);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim();
    if (cleanUser.length < 2) {
      setError('Username must be at least 2 characters.');
      return;
    }
    if (newPassword.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ username: cleanUser, password: newPassword }),
      });
      const data = (await res.json()) as { token?: string; username?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error ?? 'Failed to update admin login.');
        setSubmitting(false);
        return;
      }
      onUpdated(data.token, data.username ?? cleanUser);
    } catch {
      setError('Network error while saving login.');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
    >
      <div className="w-full max-w-sm bg-white rounded-xl border border-stone-200 shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#0F5132]" aria-hidden="true" />
            <h2 id="change-password-title" className="font-display text-base font-bold text-stone-900">
              Admin Login Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label htmlFor="edit-admin-user" className="block text-xs font-semibold text-stone-700 mb-1.5">
              Admin Username
            </label>
            <input
              id="edit-admin-user"
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError(null);
              }}
              className="w-full h-10 px-3 text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-[#0F5132] focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="edit-admin-pass" className="block text-xs font-semibold text-stone-700 mb-1.5">
              New Password
            </label>
            <input
              id="edit-admin-pass"
              type="password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (error) setError(null);
              }}
              placeholder="At least 4 characters"
              className="w-full h-10 px-3 text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-[#0F5132] focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="edit-admin-pass-confirm" className="block text-xs font-semibold text-stone-700 mb-1.5">
              Confirm New Password
            </label>
            <input
              id="edit-admin-pass-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Re-enter password"
              className="w-full h-10 px-3 text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-[#0F5132] focus:bg-white"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-red-600" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#0B3D26] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Login'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
