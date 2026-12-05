import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { LogIn, Moon, PhoneCall, ShieldCheck, Sun } from 'lucide-react';
import { AllowlistModal } from './components/AllowlistModal.tsx';
import { DemoFeedList } from './components/DemoFeedList.tsx';
import { GoogleSignInPage } from './components/GoogleSignInPage.tsx';
import { LiveCallCompanionModal } from './components/LiveCallCompanionModal.tsx';
import { MessageComposer } from './components/MessageComposer.tsx';
import { MessageInspector } from './components/MessageInspector.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';
import { ScamAssistantWidget } from './components/ScamAssistantWidget.tsx';
import { createInitialDemoMessages } from './data/examples.ts';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase.ts';
import type {
  Channel,
  MonitorMessage,
  ResolutionState,
  ScamAnalysis,
  ThemeMode,
  TrustedEntry,
  TrustedEntryType,
  VerdictStatus,
} from './types.ts';
import { verifyEvidenceAgainstMessage } from './utils/textSegments.ts';

function readInitialTheme(): ThemeMode {
  if (typeof document !== 'undefined') {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  }
  return 'light';
}

const ANALYSIS_CACHE_KEY = 'byp-analysis-cache-v1';
const LOCAL_ALLOWLIST_KEY = 'byp-local-allowlist-v1';

function makeCacheKey(channel: Channel, text: string): string {
  return `${channel}::${text.trim()}`;
}

function readCachedAnalysis(channel: Channel, text: string): ScamAnalysis | null {
  try {
    const raw = sessionStorage.getItem(ANALYSIS_CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, ScamAnalysis>;
    return map[makeCacheKey(channel, text)] ?? null;
  } catch {
    return null;
  }
}

function writeCachedAnalysis(
  channel: Channel,
  text: string,
  analysis: ScamAnalysis
) {
  try {
    const raw = sessionStorage.getItem(ANALYSIS_CACHE_KEY);
    const map: Record<string, ScamAnalysis> = raw ? JSON.parse(raw) : {};
    map[makeCacheKey(channel, text)] = analysis;
    sessionStorage.setItem(ANALYSIS_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or restricted-environment errors
  }
}

function readLocalAllowlist(): TrustedEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_ALLOWLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as TrustedEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAllowlist(entries: TrustedEntry[]) {
  try {
    localStorage.setItem(LOCAL_ALLOWLIST_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota or restricted-environment errors
  }
}

function buildInitialMessages(): MonitorMessage[] {
  return createInitialDemoMessages().map((msg) => {
    const cached = readCachedAnalysis(msg.channel, msg.text);
    if (cached) {
      return {
        ...msg,
        analysisState: 'done',
        analysis: cached,
      };
    }
    return msg;
  });
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [messages, setMessages] = useState<MonitorMessage[]>(buildInitialMessages);
  const [selectedId, setSelectedId] = useState<string | null>(
    () => createInitialDemoMessages()[0]?.id ?? null
  );
  const [activeFilter, setActiveFilter] = useState<Channel | 'all'>('all');
  const [resolutionFilter, setResolutionFilter] = useState<
    ResolutionState | 'all'
  >('all');
  const [mobileView, setMobileView] = useState<'feed' | 'detail'>('feed');

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [allowlist, setAllowlist] = useState<TrustedEntry[]>(readLocalAllowlist);
  const [savedCheckIds, setSavedCheckIds] = useState<string[]>([]);
  const [showCallCompanion, setShowCallCompanion] = useState(false);
  const [showAllowlistModal, setShowAllowlistModal] = useState(false);
  const [pageView, setPageView] = useState<'inbox' | 'signin'>(() =>
    typeof window !== 'undefined' && window.location.pathname === '/signin'
      ? 'signin'
      : 'inbox'
  );
  const [channelSignal, setChannelSignal] = useState<{
    channel: Channel;
    seq: number;
  } | null>(null);

  const startedIdsRef = useRef<Set<string>>(new Set());
  const shareHandledRef = useRef(false);

  const navigateTo = useCallback((nextView: 'inbox' | 'signin') => {
    setPageView(nextView);
    if (typeof window !== 'undefined') {
      const targetPath = nextView === 'signin' ? '/signin' : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
  }, []);

  useEffect(() => {
    function handlePopState() {
      setPageView(window.location.pathname === '/signin' ? 'signin' : 'inbox');
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  function toggleTheme() {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      try {
        localStorage.setItem('byp-theme', next);
      } catch {
        // Ignore storage errors in restricted environments
      }
      return next;
    });
  }

  const runAnalysis = useCallback(
    async (msg: {
      id: string;
      channel: Channel;
      sender: string;
      subject?: string;
      text: string;
    }) => {
      setMessages((prev) =>
        prev.map((item) =>
          item.id === msg.id
            ? { ...item, analysisState: 'checking', errorMessage: undefined }
            : item
        )
      );

      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channel: msg.channel,
            sender: msg.sender,
            subject: msg.subject,
            text: msg.text,
          }),
        });

        const data = (await res.json()) as {
          analysis?: ScamAnalysis;
          error?: string;
        };

        if (!res.ok || !data.analysis) {
          throw new Error(
            data.error || 'Analysis could not be completed. Please try again.'
          );
        }

        writeCachedAnalysis(msg.channel, msg.text, data.analysis);

        setMessages((prev) =>
          prev.map((item) =>
            item.id === msg.id
              ? {
                  ...item,
                  analysisState: 'done',
                  analysis: data.analysis,
                  errorMessage: undefined,
                }
              : item
          )
        );
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : 'Analysis could not be completed. Please try again.';

        setMessages((prev) =>
          prev.map((item) =>
            item.id === msg.id
              ? {
                  ...item,
                  analysisState: 'error',
                  errorMessage,
                }
              : item
          )
        );
      }
    },
    []
  );

  // Firebase Auth state subscription
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setAllowlist(readLocalAllowlist());
        setSavedCheckIds([]);
      }
    });
    return unsubscribe;
  }, []);

  // Live Firestore subscriptions when signed in with a verified email
  const verifiedUid = authReady && user?.emailVerified ? user.uid : null;

  useEffect(() => {
    if (!verifiedUid) return;

    const allowlistPath = 'trustedEntries';
    const allowlistQuery = query(
      collection(db, allowlistPath),
      where('ownerId', '==', verifiedUid),
      limit(50)
    );

    const unsubAllowlist = onSnapshot(
      allowlistQuery,
      (snapshot) => {
        const entries: TrustedEntry[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            entryType: (data.entryType as TrustedEntryType) || 'phone',
            label: String(data.label ?? ''),
            value: String(data.value ?? ''),
            safeWordHint: String(data.safeWordHint ?? ''),
          };
        });
        setAllowlist(entries);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, allowlistPath);
      }
    );

    const savedPath = 'savedChecks';
    const savedQuery = query(
      collection(db, savedPath),
      where('ownerId', '==', verifiedUid),
      limit(30)
    );

    const unsubSaved = onSnapshot(
      savedQuery,
      (snapshot) => {
        const syncedIds: string[] = [];
        const withSortKey = snapshot.docs.map((d) => {
          syncedIds.push(d.id);
          const data = d.data();
          const text = String(data.text ?? '');
          const createdAtMs =
            data.createdAt && typeof data.createdAt.toMillis === 'function'
              ? (data.createdAt.toMillis() as number)
              : 0;
          const quotes = Array.isArray(data.evidenceQuotes)
            ? data.evidenceQuotes.filter((q): q is string => typeof q === 'string')
            : [];
          const reconstructedEvidence = verifyEvidenceAgainstMessage(
            text,
            quotes.map((quote, idx) => ({
              id: `saved-ev-${idx + 1}`,
              quote,
              whatItAsks: 'Saved flagged phrase from earlier check',
              reason: 'Included from your saved scam check history.',
              startIndex: 0,
              endIndex: 0,
            }))
          );

          const msg: MonitorMessage = {
            id: `saved-${d.id}`,
            savedCheckId: d.id,
            channel: (data.channel as Channel) || 'sms',
            sender: String(data.sender ?? 'Saved sender'),
            subject: data.subject ? String(data.subject) : undefined,
            text,
            receivedAt: 'Saved',
            sourceKind:
              (data.sourceKind as MonitorMessage['sourceKind']) || 'text',
            resolution:
              (data.resolution as ResolutionState) || 'unresolved',
            completedActions: Array.isArray(data.completedActions)
              ? data.completedActions.filter(
                  (a): a is string => typeof a === 'string'
                )
              : [],
            analysisState: 'done',
            analysis: {
              status:
                (data.status as VerdictStatus) || 'Needs more context',
              scamType: String(data.scamType ?? 'Other'),
              nextStep: String(data.nextStep ?? ''),
              cautionNote: String(data.cautionNote ?? ''),
              evidence: reconstructedEvidence,
            },
          };

          return { createdAtMs, msg };
        });

        withSortKey.sort((a, b) => b.createdAtMs - a.createdAtMs);
        const syncedMessages = withSortKey.map((item) => item.msg);

        setSavedCheckIds(syncedIds);
        setMessages((prev) => {
          const nonSynced = prev.filter(
            (m) => !m.savedCheckId || !syncedIds.includes(m.savedCheckId)
          );
          const syncedTextSet = new Set(
            syncedMessages.map((s) => `${s.channel}::${s.text.trim()}`)
          );
          const filteredNonSynced = nonSynced.filter(
            (m) => !syncedTextSet.has(`${m.channel}::${m.text.trim()}`)
          );
          return [...syncedMessages, ...filteredNonSynced];
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, savedPath);
      }
    );

    return () => {
      unsubAllowlist();
      unsubSaved();
    };
  }, [verifiedUid]);

  // Automatically check initial simulated Demo Feed messages sequentially on mount
  useEffect(() => {
    let cancelled = false;
    const initialQueue = messages.filter(
      (msg) => msg.analysisState === 'checking' && !startedIdsRef.current.has(msg.id)
    );
    if (initialQueue.length === 0) return;

    for (const msg of initialQueue) {
      startedIdsRef.current.add(msg.id);
    }

    (async () => {
      for (const msg of initialQueue) {
        if (cancelled) break;
        await runAnalysis(msg);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [messages, runAnalysis]);

  // Handle PWA Web Share Target incoming parameters (?share=1&title=...&text=...&url=...)
  useEffect(() => {
    if (shareHandledRef.current || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const title = params.get('title')?.trim() ?? '';
    const sharedText = params.get('text')?.trim() ?? '';
    const sharedUrl = params.get('url')?.trim() ?? '';
    const hasShare =
      params.has('share') || Boolean(title || sharedText || sharedUrl);

    if (!hasShare) return;
    shareHandledRef.current = true;

    const combinedText = [title, sharedText, sharedUrl]
      .filter(Boolean)
      .join('\n')
      .trim()
      .slice(0, 4000);

    window.history.replaceState({}, '', window.location.pathname);

    if (!combinedText) return;

    const inferredChannel: Channel =
      title && sharedText.includes('@') ? 'email' : 'sms';
    const newId = `share-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const sharedMsg: MonitorMessage = {
      id: newId,
      channel: inferredChannel,
      sender: 'Shared from device',
      subject: title ? title.slice(0, 200) : 'Shared message',
      text: combinedText,
      receivedAt: 'Shared now',
      sourceKind: 'text',
      resolution: 'unresolved',
      completedActions: [],
      analysisState: 'checking',
    };

    startedIdsRef.current.add(newId);
    setMessages((prev) => [sharedMsg, ...prev]);
    setSelectedId(newId);
    setMobileView('detail');
    void runAnalysis(sharedMsg);
  }, [runAnalysis]);

  async function handleSignIn() {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      if (pageView === 'signin') {
        navigateTo('inbox');
      }
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google sign-in popup. Allow popups for this site or open the app in a standalone tab and try again.'
        );
      } else if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        setAuthError('Sign-in was canceled before finishing.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'This domain is not yet authorized for Google sign-in in Firebase Auth settings.'
        );
      } else {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Google sign-in could not be completed.'
        );
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Could not sign out right now.'
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleAddAllowlistEntry(entry: Omit<TrustedEntry, 'id'>) {
    const cleanLabel = entry.label.trim().slice(0, 80);
    const cleanValue = entry.value.trim().slice(0, 120);
    const cleanHint = entry.safeWordHint.trim().slice(0, 140);
    const id = `allow-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (verifiedUid) {
      const path = `trustedEntries/${id}`;
      try {
        await setDoc(doc(db, 'trustedEntries', id), {
          ownerId: verifiedUid,
          entryType: entry.entryType,
          label: cleanLabel,
          value: cleanValue,
          safeWordHint: cleanHint,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
      return;
    }

    setAllowlist((prev) => {
      const next: TrustedEntry[] = [
        {
          id,
          entryType: entry.entryType,
          label: cleanLabel,
          value: cleanValue,
          safeWordHint: cleanHint,
        },
        ...prev,
      ];
      writeLocalAllowlist(next);
      return next;
    });
  }

  async function handleDeleteAllowlistEntry(id: string) {
    if (verifiedUid) {
      const path = `trustedEntries/${id}`;
      try {
        await deleteDoc(doc(db, 'trustedEntries', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
      return;
    }

    setAllowlist((prev) => {
      const next = prev.filter((item) => item.id !== id);
      writeLocalAllowlist(next);
      return next;
    });
  }

  async function handleSaveCheck(messageId: string) {
    if (!verifiedUid) return;
    const msg = messages.find((m) => m.id === messageId);
    if (!msg || msg.analysisState !== 'done' || !msg.analysis || msg.savedCheckId) {
      return;
    }

    const checkId = `chk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const path = `savedChecks/${checkId}`;

    try {
      await setDoc(doc(db, 'savedChecks', checkId), {
        ownerId: verifiedUid,
        channel: msg.channel,
        sender: (msg.sender.trim() || 'Unknown sender').slice(0, 120),
        subject: (msg.subject ?? '').trim().slice(0, 200),
        text: msg.text.trim().slice(0, 4000),
        sourceKind: msg.sourceKind ?? 'text',
        resolution: msg.resolution,
        status: msg.analysis.status,
        scamType: (msg.analysis.scamType.trim() || 'Other').slice(0, 48),
        nextStep: msg.analysis.nextStep.trim().slice(0, 360),
        cautionNote: msg.analysis.cautionNote.trim().slice(0, 260),
        evidenceQuotes: msg.analysis.evidence
          .slice(0, 3)
          .map((e) => e.quote.slice(0, 400)),
        completedActions: msg.completedActions
          .slice(0, 10)
          .map((a) => a.slice(0, 64)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setMessages((prev) =>
        prev.map((item) =>
          item.id === messageId ? { ...item, savedCheckId: checkId } : item
        )
      );
      setSelectedId((prevSel) =>
        prevSel === messageId ? `saved-${checkId}` : prevSel
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  function handleSendMessage(payload: {
    channel: Channel;
    sender: string;
    subject?: string;
    text: string;
    sourceKind?: 'text' | 'screenshot' | 'audio';
    screenshotPreviewUrl?: string;
  }) {
    const newId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newMessage: MonitorMessage = {
      id: newId,
      channel: payload.channel,
      sender: payload.sender,
      subject: payload.subject,
      text: payload.text,
      receivedAt: 'Just now',
      sourceKind: payload.sourceKind ?? 'text',
      screenshotPreviewUrl: payload.screenshotPreviewUrl,
      resolution: 'unresolved',
      completedActions: [],
      analysisState: 'checking',
    };

    startedIdsRef.current.add(newId);
    setMessages((prev) => [newMessage, ...prev]);
    setSelectedId(newId);
    setActiveFilter((prev) =>
      prev !== 'all' && prev !== payload.channel ? 'all' : prev
    );
    setResolutionFilter((prev) => (prev === 'handled' ? 'all' : prev));
    setMobileView('detail');
    void runAnalysis(newMessage);
  }

  function handleSelectMessage(id: string) {
    setSelectedId(id);
    setMobileView('detail');
    const target = messages.find((m) => m.id === id);
    if (target && target.analysisState === 'idle') {
      const cached = readCachedAnalysis(target.channel, target.text);
      if (cached) {
        setMessages((prev) =>
          prev.map((item) =>
            item.id === target.id
              ? { ...item, analysisState: 'done', analysis: cached }
              : item
          )
        );
      } else {
        void runAnalysis(target);
      }
    }
  }

  function handleRetryMessage(id: string) {
    const target = messages.find((m) => m.id === id);
    if (!target) return;
    void runAnalysis(target);
  }

  function syncSavedCheckProgress(
    savedCheckId: string,
    resolution: ResolutionState,
    completedActions: string[]
  ) {
    if (!verifiedUid) return;
    const path = `savedChecks/${savedCheckId}`;
    void updateDoc(doc(db, 'savedChecks', savedCheckId), {
      resolution,
      completedActions: completedActions.slice(0, 10).map((a) => a.slice(0, 64)),
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      handleFirestoreError(err, OperationType.UPDATE, path);
    });
  }

  function handleToggleHandled(id: string) {
    const target = messages.find((m) => m.id === id);
    if (!target) return;
    const nextResolution: ResolutionState =
      target.resolution === 'handled' ? 'unresolved' : 'handled';

    setMessages((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, resolution: nextResolution } : item
      )
    );

    if (target.savedCheckId) {
      syncSavedCheckProgress(
        target.savedCheckId,
        nextResolution,
        target.completedActions
      );
    }
  }

  function handleToggleChecklistAction(messageId: string, actionId: string) {
    const target = messages.find((m) => m.id === messageId);
    if (!target) return;
    const exists = target.completedActions.includes(actionId);
    const nextActions = exists
      ? target.completedActions.filter((a) => a !== actionId)
      : [...target.completedActions, actionId];

    setMessages((prev) =>
      prev.map((item) =>
        item.id === messageId ? { ...item, completedActions: nextActions } : item
      )
    );

    if (target.savedCheckId) {
      syncSavedCheckProgress(target.savedCheckId, target.resolution, nextActions);
    }
  }

  function handleFocusComposer(targetChannel?: Channel) {
    if (targetChannel) {
      setChannelSignal((prev) => ({
        channel: targetChannel,
        seq: (prev?.seq ?? 0) + 1,
      }));
    }
    setMobileView('feed');
    window.setTimeout(() => {
      const textarea = document.getElementById(
        'test-message-input'
      ) as HTMLTextAreaElement | null;
      textarea?.focus();
      textarea?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }

  const selectedMessage =
    messages.find((m) => m.id === selectedId) ?? messages[0] ?? null;

  if (pageView === 'signin') {
    return (
      <GoogleSignInPage
        user={user}
        authReady={authReady}
        authBusy={authBusy}
        authError={authError}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        onBackToInbox={() => navigateTo('inbox')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#0E1116] text-[#17191E] dark:text-[#F3F4F6] flex flex-col">
      <header className="sticky top-0 z-30 h-14 bg-[#FAF8F5]/95 dark:bg-[#0E1116]/95 backdrop-blur-sm border-b border-[#E6E1D8] dark:border-[#272E3B]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <a
            href="/"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#17191E] dark:text-[#F3F4F6] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
          >
            Before You Pay
          </a>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowCallCompanion(true)}
              title="On a call right now?"
              aria-label="Open live call companion"
              className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#1C212C] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <PhoneCall className="w-4 h-4 text-[#D97706] dark:text-[#F59E0B]" aria-hidden="true" />
              <span className="hidden md:inline">On a call?</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAllowlistModal(true)}
              title="Personal Allowlist & Saved History"
              aria-label="Open personal allowlist and account sync"
              className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#1C212C] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <ShieldCheck
                className={`w-4 h-4 ${
                  user ? 'text-[#1D4ED8] dark:text-[#60A5FA]' : 'text-[#525660] dark:text-[#A1A9B8]'
                }`}
                aria-hidden="true"
              />
              <span className="hidden lg:inline">
                {user ? 'Allowlist · Synced' : 'Allowlist'}
              </span>
            </button>

            <PWAInstallButton />

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
              title={
                theme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
              className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#1C212C] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden xl:inline">
                {theme === 'dark' ? 'Light' : 'Dark'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('signin')}
              title={user ? `Account: ${user.email}` : 'Sign in with Google'}
              aria-label={user ? 'Manage Google account' : 'Sign in with Google'}
              className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#1C212C] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              {user ? (
                <>
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-[#1D4ED8] text-white text-[10px] font-semibold inline-flex items-center justify-center shrink-0">
                      {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[96px] truncate">
                    {(user.displayName || 'Account').split(' ')[0]}
                  </span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign in</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleFocusComposer()}
              className="min-h-[40px] px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0E1116]"
            >
              New test
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-6 pb-24">
        <div className="lg:grid lg:grid-cols-[410px_1fr] lg:gap-6 lg:items-start">
          {/* Left column on desktop; primary feed screen on mobile */}
          <div
            className={`space-y-4 ${
              mobileView === 'detail' ? 'hidden lg:block' : 'block'
            }`}
          >
            <MessageComposer
              channelSignal={channelSignal}
              onSendMessage={handleSendMessage}
            />
            <DemoFeedList
              messages={messages}
              selectedId={selectedMessage?.id ?? null}
              activeFilter={activeFilter}
              resolutionFilter={resolutionFilter}
              onFilterChange={setActiveFilter}
              onResolutionFilterChange={setResolutionFilter}
              onSelectMessage={handleSelectMessage}
              onRetryMessage={handleRetryMessage}
            />
          </div>

          {/* Right reading pane on desktop; full single-column detail screen on mobile */}
          <div
            className={`${
              mobileView === 'detail' ? 'block' : 'hidden lg:block'
            } lg:sticky lg:top-20`}
          >
            <MessageInspector
              message={selectedMessage}
              allowlist={allowlist}
              isSignedIn={Boolean(verifiedUid)}
              onBackMobile={() => setMobileView('feed')}
              onRetry={handleRetryMessage}
              onToggleHandled={handleToggleHandled}
              onToggleChecklistAction={handleToggleChecklistAction}
              onOpenCallCompanion={() => setShowCallCompanion(true)}
              onOpenAllowlist={() => setShowAllowlistModal(true)}
              onQuickAddTrusted={handleAddAllowlistEntry}
              onSaveCheck={handleSaveCheck}
            />
          </div>
        </div>
      </main>

      <LiveCallCompanionModal
        isOpen={showCallCompanion}
        onClose={() => setShowCallCompanion(false)}
        onLogCallTranscript={() => handleFocusComposer('call_transcript')}
      />

      <AllowlistModal
        isOpen={showAllowlistModal}
        onClose={() => setShowAllowlistModal(false)}
        user={user}
        authBusy={authBusy}
        authError={authError}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        allowlist={allowlist}
        onAddEntry={handleAddAllowlistEntry}
        onDeleteEntry={handleDeleteAllowlistEntry}
        savedCheckCount={savedCheckIds.length}
      />

      <OfflineIndicator />
      <ScamAssistantWidget activeMessage={selectedMessage} />
    </div>
  );
}
