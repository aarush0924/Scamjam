import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { ThemeMode } from '../types.ts';

interface GoogleSignInPageProps {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onBackToInbox: () => void;
}

function GoogleLogo() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function GoogleSignInPage({
  user,
  authReady,
  authBusy,
  authError,
  theme,
  onToggleTheme,
  onSignIn,
  onSignOut,
  onBackToInbox,
}: GoogleSignInPageProps) {
  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#0E1116] text-[#17191E] dark:text-[#F3F4F6] flex flex-col">
      <header className="h-14 border-b border-[#E6E1D8] dark:border-[#272E3B] bg-[#FAF8F5]/95 dark:bg-[#0E1116]/95">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToInbox}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] min-h-[40px] px-2 -ml-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Demo Feed</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#1C212C] rounded-lg transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {theme === 'dark' ? 'Light' : 'Dark'}
            </span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <section
          aria-labelledby="google-signin-heading"
          className="w-full max-w-md bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-6 sm:p-8 shadow-sm space-y-6"
        >
          <div className="space-y-2 text-center">
            <div className="mx-auto w-11 h-11 rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#DBEAFE] dark:border-[#1E40AF]/60 flex items-center justify-center">
              <ShieldCheck
                className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]"
                aria-hidden="true"
              />
            </div>
            <p className="font-display text-xs font-semibold uppercase tracking-wider text-[#525660] dark:text-[#A1A9B8]">
              Before You Pay
            </p>
            <h1
              id="google-signin-heading"
              className="font-display text-2xl font-bold tracking-tight text-[#17191E] dark:text-[#F3F4F6]"
            >
              {user ? 'Your Google account' : 'Sign in with Google'}
            </h1>
            <p className="text-sm text-[#525660] dark:text-[#A1A9B8]">
              {user
                ? 'Your saved fraud checks and trusted allowlist are linked to this account.'
                : 'Keep your saved scam checks and trusted family contacts synced across your devices.'}
            </p>
          </div>

          {!authReady ? (
            <div className="py-6 flex items-center justify-center gap-2 text-sm text-[#525660] dark:text-[#A1A9B8]">
              <Loader2
                className="w-4 h-4 animate-spin text-[#1D4ED8] dark:text-[#60A5FA]"
                aria-hidden="true"
              />
              <span>Checking sign-in status…</span>
            </div>
          ) : user ? (
            <div className="space-y-4">
              <div className="bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-4 flex items-center gap-3">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full border border-[#E6E1D8] dark:border-[#272E3B] object-cover shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-[#1D4ED8] text-white font-display font-semibold flex items-center justify-center shrink-0">
                    {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#17191E] dark:text-[#F3F4F6] truncate">
                    {user.displayName || 'Google User'}
                  </p>
                  <p className="text-xs text-[#525660] dark:text-[#A1A9B8] truncate">
                    {user.email}
                  </p>
                </div>
                <CheckCircle2
                  className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                  aria-hidden="true"
                />
              </div>

              <button
                type="button"
                onClick={onBackToInbox}
                className="w-full min-h-[46px] px-4 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                Open Scam Monitor Inbox
              </button>

              <button
                type="button"
                disabled={authBusy}
                onClick={onSignOut}
                className="w-full min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 text-sm font-medium text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#232936] disabled:opacity-50 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>{authBusy ? 'Signing out…' : 'Sign out'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignIn}
                className="w-full min-h-[48px] px-4 py-2.5 inline-flex items-center justify-center gap-3 text-sm font-medium text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#1C212C] border border-[#D5CEC2] dark:border-[#364052] hover:bg-[#FAF8F5] dark:hover:bg-[#232936] active:scale-[0.99] disabled:opacity-55 rounded-lg shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                {authBusy ? (
                  <Loader2
                    className="w-5 h-5 animate-spin text-[#1D4ED8] dark:text-[#60A5FA]"
                    aria-hidden="true"
                  />
                ) : (
                  <GoogleLogo />
                )}
                <span>
                  {authBusy ? 'Signing in with Google…' : 'Continue with Google'}
                </span>
              </button>

              {authError && (
                <div
                  role="alert"
                  className="bg-[#FFFBEB] dark:bg-[#261909] border border-[#F59E0B]/45 dark:border-[#D97706]/50 rounded-lg p-3 text-xs text-[#92400E] dark:text-[#FBBF24]"
                >
                  {authError}
                </div>
              )}

              <div className="pt-4 border-t border-[#EFECE6] dark:border-[#222936] space-y-2 text-xs text-[#525660] dark:text-[#A1A9B8]">
                <p className="font-medium text-[#17191E] dark:text-[#F3F4F6]">
                  Why sign in?
                </p>
                <ul className="space-y-1.5">
                  <li>· Save checked messages and checklist progress across devices.</li>
                  <li>· Sync your personal allowlist of family numbers and bank domains.</li>
                  <li>· Always optional—you can test and inspect messages without an account.</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={onBackToInbox}
                className="w-full min-h-[44px] px-4 py-2 text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#232936] rounded-lg transition-colors"
              >
                Continue to Demo Feed without signing in
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
