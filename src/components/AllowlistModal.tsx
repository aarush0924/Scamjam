import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  LogIn,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { TrustedEntry, TrustedEntryType } from '../types.ts';

interface AllowlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  allowlist: TrustedEntry[];
  onAddEntry: (entry: Omit<TrustedEntry, 'id'>) => Promise<void> | void;
  onDeleteEntry: (id: string) => Promise<void> | void;
  savedCheckCount: number;
}

export function AllowlistModal({
  isOpen,
  onClose,
  user,
  authBusy,
  authError,
  onSignIn,
  onSignOut,
  allowlist,
  onAddEntry,
  onDeleteEntry,
  savedCheckCount,
}: AllowlistModalProps) {
  const [entryType, setEntryType] = useState<TrustedEntryType>('phone');
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const [safeWordHint, setSafeWordHint] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const cleanLabel = label.trim().slice(0, 80);
    const cleanValue = value.trim().slice(0, 120);
    const cleanHint = safeWordHint.trim().slice(0, 140);

    if (!cleanLabel || !cleanValue) {
      setFormError('Enter both a contact name and a phone number, domain, or email.');
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      await onAddEntry({
        entryType,
        label: cleanLabel,
        value: cleanValue,
        safeWordHint: cleanHint,
      });
      setLabel('');
      setValue('');
      setSafeWordHint('');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not save trusted entry.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="allowlist-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl shadow-xl">
        <div className="px-5 py-4 border-b border-[#EFECE6] dark:border-[#222936] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck
              className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
              aria-hidden="true"
            />
            <h2
              id="allowlist-modal-title"
              className="font-display text-base font-semibold text-[#17191E] dark:text-[#F3F4F6] truncate"
            >
              Personal Allowlist &amp; Saved History
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close personal allowlist"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#525660] dark:text-[#A1A9B8] hover:bg-[#FAF8F5] dark:hover:bg-[#1C212C] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Optional account sync box */}
          <div className="bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#17191E] dark:text-[#F3F4F6] flex items-center gap-1.5">
                  <Cloud className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>Optional cross-device sync</span>
                </h3>
                {user ? (
                  <p className="text-xs text-[#525660] dark:text-[#A1A9B8] mt-1">
                    Signed in as{' '}
                    <strong className="text-[#17191E] dark:text-[#F3F4F6]">
                      {user.displayName || user.email}
                    </strong>
                    . {savedCheckCount} saved{' '}
                    {savedCheckCount === 1 ? 'check' : 'checks'} synced to your account.
                  </p>
                ) : (
                  <p className="text-xs text-[#525660] dark:text-[#A1A9B8] mt-1">
                    Sign in with Google only if you want to save checked messages and your trusted allowlist across devices. Everything works locally without signing in.
                  </p>
                )}
              </div>

              {user ? (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onSignOut}
                  className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#232936] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onSignIn}
                  className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{authBusy ? 'Signing in…' : 'Sign in'}</span>
                </button>
              )}
            </div>

            {authError && (
              <p className="text-xs text-[#92400E] dark:text-[#FBBF24]" role="alert">
                {authError}
              </p>
            )}
          </div>

          {/* Add trusted entry form */}
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#17191E] dark:text-[#F3F4F6]">
              Add a verified contact or company domain
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="allowlist-type"
                  className="block text-xs text-[#525660] dark:text-[#A1A9B8] mb-1"
                >
                  Type
                </label>
                <select
                  id="allowlist-type"
                  value={entryType}
                  onChange={(e) => setEntryType(e.target.value as TrustedEntryType)}
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg"
                >
                  <option value="phone">Trusted phone number</option>
                  <option value="domain">Official company domain</option>
                  <option value="email">Verified email address</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="allowlist-label"
                  className="block text-xs text-[#525660] dark:text-[#A1A9B8] mb-1"
                >
                  Name / Label
                </label>
                <input
                  id="allowlist-label"
                  type="text"
                  maxLength={80}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. Maya (Real Cell) or Chase"
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="allowlist-value"
                className="block text-xs text-[#525660] dark:text-[#A1A9B8] mb-1"
              >
                {entryType === 'phone'
                  ? 'Known phone number'
                  : entryType === 'domain'
                    ? 'Verified domain (e.g. chase.com)'
                    : 'Verified email address'}
              </label>
              <input
                id="allowlist-value"
                type="text"
                maxLength={120}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={
                  entryType === 'phone'
                    ? '+1 (646) 555-0100'
                    : entryType === 'domain'
                      ? 'chase.com'
                      : 'support@chase.com'
                }
                className="w-full min-h-[40px] px-3 py-1.5 text-sm font-mono-data text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg"
              />
            </div>

            <div>
              <label
                htmlFor="allowlist-hint"
                className="block text-xs text-[#525660] dark:text-[#A1A9B8] mb-1"
              >
                Callback / safe-word reminder (optional — write a hint, not the secret word itself)
              </label>
              <input
                id="allowlist-hint"
                type="text"
                maxLength={140}
                value={safeWordHint}
                onChange={(e) => setSafeWordHint(e.target.value)}
                placeholder="e.g. Ask what we named our childhood dog"
                className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg"
              />
            </div>

            {formError && (
              <p className="text-xs text-[#92400E] dark:text-[#FBBF24]" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[42px] px-4 py-2 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] disabled:opacity-50 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Saving…' : 'Save to personal allowlist'}</span>
            </button>
          </form>

          {/* Existing entries */}
          <div className="pt-3 border-t border-[#EFECE6] dark:border-[#222936]">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wide text-[#525660] dark:text-[#A1A9B8] mb-2.5">
              Saved trusted entries ({allowlist.length})
            </h3>
            {allowlist.length === 0 ? (
              <p className="text-xs text-[#727782] dark:text-[#7C8596]">
                No trusted numbers or domains saved yet. Adding your real family numbers and bank domains helps highlight unfamiliar senders faster.
              </p>
            ) : (
              <ul className="space-y-2">
                {allowlist.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-start justify-between gap-3 bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#17191E] dark:text-[#F3F4F6] truncate">
                        {entry.label}
                      </p>
                      <p className="text-xs font-mono-data text-[#525660] dark:text-[#A1A9B8] break-all">
                        {entry.entryType.toUpperCase()} · {entry.value}
                      </p>
                      {entry.safeWordHint && (
                        <p className="text-xs text-[#727782] dark:text-[#7C8596] mt-1">
                          Hint: {entry.safeWordHint}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteEntry(entry.id)}
                      aria-label={`Remove ${entry.label}`}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#525660] dark:text-[#A1A9B8] hover:text-[#92400E] dark:hover:text-[#FBBF24] hover:bg-white dark:hover:bg-[#151921] transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
