import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowIOSGuide(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#1C212C] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
      >
        <Download className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
        <span className="hidden sm:inline">Install app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[40px] px-2.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#1C212C] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <Share className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div className="w-full max-w-sm rounded-xl bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] p-5 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <h3
                  id="ios-install-title"
                  className="font-display text-base font-semibold text-[#17191E] dark:text-[#F3F4F6]"
                >
                  Install Before You Pay
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#525660] dark:text-[#A1A9B8] hover:bg-[#FAF8F5] dark:hover:bg-[#1C212C]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[#525660] dark:text-[#A1A9B8] list-decimal list-inside">
                <li>
                  Tap the <strong className="text-[#17191E] dark:text-[#F3F4F6]">Share</strong> button in Safari.
                </li>
                <li>
                  Scroll down and choose{' '}
                  <strong className="text-[#17191E] dark:text-[#F3F4F6]">
                    Add to Home Screen
                  </strong>
                  .
                </li>
              </ol>
              <p className="mt-3 text-xs text-[#727782] dark:text-[#7C8596]">
                Once installed, you can share texts or links directly into Before You Pay from supported apps.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full min-h-[42px] rounded-lg text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
