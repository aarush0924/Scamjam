import { useEffect, useState } from 'react';
import { PhoneOff, ShieldAlert, X } from 'lucide-react';

interface LiveCallCompanionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogCallTranscript: () => void;
}

type CallScenarioId = 'bank' | 'govt' | 'tech' | 'family';

interface CallScenario {
  id: CallScenarioId;
  label: string;
  redFlag: string;
  scriptLines: string[];
  verifyNext: string;
}

const SCENARIOS: CallScenario[] = [
  {
    id: 'bank',
    label: 'Bank / Fraud Dept',
    redFlag:
      'Real banks never tell you to move money to a "safe account," read back a 6-digit login code, or stay on the line while visiting a branch or ATM.',
    scriptLines: [
      '“I do not verify account alerts on incoming calls. I am hanging up now and calling the number printed on the back of my debit card.”',
      '“Do not send me another text code—I will speak directly with my bank’s fraud desk.”',
    ],
    verifyNext:
      'Hang up completely, wait 30 seconds for a clear dial tone, and call the number on the back of your card or open your bank app directly.',
  },
  {
    id: 'govt',
    label: 'IRS / Police / Govt',
    redFlag:
      'Government agencies never threaten immediate arrest on a phone call or demand gift cards, wire transfers, or Bitcoin ATMs to clear a warrant.',
    scriptLines: [
      '“I do not resolve government or tax notices over the phone or pay with gift cards or wire transfers.”',
      '“Please send any official notice by postal mail. Goodbye.”',
    ],
    verifyNext:
      'Hang up right away. If you want peace of mind, look up the agency’s official .gov website yourself and call their published public number.',
  },
  {
    id: 'tech',
    label: 'Tech Support',
    redFlag:
      'Legitimate companies never ask you to install remote-control apps (AnyDesk, TeamViewer) or pay with prepaid gift cards to unlock your device.',
    scriptLines: [
      '“I will not install remote-access software or share access to my computer or banking screen.”',
      '“I am disconnecting now and contacting support through the official website I type myself.”',
    ],
    verifyNext:
      'Close the browser window or restart your device if a pop-up locked the screen. Never call a toll-free number shown inside an unexpected browser warning.',
  },
  {
    id: 'family',
    label: 'Family Emergency',
    redFlag:
      'Scammers use voice cloning or urgent "accident/bail" stories and beg you not to call anyone else or tell family members.',
    scriptLines: [
      '“I need a moment to check in with our family first. I am going to hang up and call you right back on your saved number.”',
      '“Before we discuss any money, answer our family safe-word question.”',
    ],
    verifyNext:
      'Hang up and call your relative directly on the phone number already saved in your contacts, or reach another family member who can confirm where they are.',
  },
];

export function LiveCallCompanionModal({
  isOpen,
  onClose,
  onLogCallTranscript,
}: LiveCallCompanionModalProps) {
  const [scenarioId, setScenarioId] = useState<CallScenarioId>('bank');

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const active =
    SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="live-call-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl shadow-xl">
        <div className="px-5 py-4 border-b border-[#EFECE6] dark:border-[#222936] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert
              className="w-4 h-4 text-[#D97706] dark:text-[#F59E0B] shrink-0"
              aria-hidden="true"
            />
            <h2
              id="live-call-title"
              className="font-display text-base font-semibold text-[#17191E] dark:text-[#F3F4F6] truncate"
            >
              On a call right now?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close live call companion"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#525660] dark:text-[#A1A9B8] hover:bg-[#FAF8F5] dark:hover:bg-[#1C212C] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Immediate pause box */}
          <div className="bg-[#FFFBEB] dark:bg-[#261909] border border-[#F59E0B]/45 dark:border-[#D97706]/50 rounded-xl p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#92400E] dark:text-[#FBBF24]">
              Three rules while on the phone
            </p>
            <ul className="mt-2 space-y-1.5 text-sm text-[#17191E] dark:text-[#F3F4F6]">
              <li>1. It is always safe to hang up—real officials do not forbid callbacks.</li>
              <li>2. Never stay on the line while buying gift cards, crypto, or wiring money.</li>
              <li>3. Never keep a call secret from a family member or trusted advisor.</li>
            </ul>
          </div>

          {/* Scenario tabs */}
          <div>
            <p className="text-xs font-medium text-[#525660] dark:text-[#A1A9B8] mb-2">
              Choose who is calling
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SCENARIOS.map((sc) => {
                const isSelected = sc.id === scenarioId;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setScenarioId(sc.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                      isSelected
                        ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border-[#1D4ED8] dark:border-[#60A5FA] text-[#1D4ED8] dark:text-[#93C5FD]'
                        : 'bg-[#FAF8F5] dark:bg-[#1C212C] border-[#E6E1D8] dark:border-[#272E3B] text-[#17191E] dark:text-[#F3F4F6] hover:bg-[#F3EFE9] dark:hover:bg-[#232936]'
                    }`}
                  >
                    {sc.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Script lines */}
          <div className="bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-4 space-y-3">
            <div>
              <h3 className="font-display text-xs font-semibold uppercase tracking-wide text-[#525660] dark:text-[#A1A9B8]">
                What to say out loud to end pressure
              </h3>
              <div className="mt-2 space-y-2">
                {active.scriptLines.map((line, idx) => (
                  <p
                    key={idx}
                    className="text-sm font-medium leading-relaxed text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#151921] border border-[#EFECE6] dark:border-[#272E3B] rounded-lg px-3 py-2.5"
                  >
                    {line}
                  </p>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#E6E1D8] dark:border-[#272E3B] space-y-1.5 text-xs text-[#525660] dark:text-[#A1A9B8]">
              <p className="text-[#92400E] dark:text-[#FBBF24] font-medium">
                {active.redFlag}
              </p>
              <p>{active.verifyNext}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogCallTranscript();
              }}
              className="flex-1 min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors"
            >
              <PhoneOff className="w-4 h-4" aria-hidden="true" />
              <span>I hung up — check what they said</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#232936] rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
