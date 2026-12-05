import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { CHANNEL_META } from '../data/examples.ts';
import type { Channel, MonitorMessage, ResolutionState } from '../types.ts';
import { ChannelIcon } from './ChannelIcon.tsx';

interface DemoFeedListProps {
  messages: MonitorMessage[];
  selectedId: string | null;
  activeFilter: Channel | 'all';
  resolutionFilter: ResolutionState | 'all';
  onFilterChange: (filter: Channel | 'all') => void;
  onResolutionFilterChange: (filter: ResolutionState | 'all') => void;
  onSelectMessage: (id: string) => void;
  onRetryMessage: (id: string) => void;
}

const FILTERS: Array<{ value: Channel | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'sms', label: 'SMS' },
  { value: 'email', label: 'Email' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'call_transcript', label: 'Calls' },
];

const RESOLUTION_FILTERS: Array<{ value: ResolutionState | 'all'; label: string }> = [
  { value: 'all', label: 'All status' },
  { value: 'unresolved', label: 'Needs review' },
  { value: 'handled', label: 'Handled' },
];

export function DemoFeedList({
  messages,
  selectedId,
  activeFilter,
  resolutionFilter,
  onFilterChange,
  onResolutionFilterChange,
  onSelectMessage,
  onRetryMessage,
}: DemoFeedListProps) {
  const filteredMessages = messages.filter((m) => {
    const channelOk = activeFilter === 'all' || m.channel === activeFilter;
    const resolutionOk =
      resolutionFilter === 'all' || m.resolution === resolutionFilter;
    return channelOk && resolutionOk;
  });

  return (
    <section
      aria-label="Demo Feed"
      className="bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl overflow-hidden"
    >
      <div className="px-4 pt-4 pb-3 border-b border-[#EFECE6] dark:border-[#222936]">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#17191E] dark:text-[#F3F4F6]">
            Demo Feed
          </h2>
          <span className="text-xs text-[#727782] dark:text-[#7C8596] font-mono-data">
            {filteredMessages.length}{' '}
            {filteredMessages.length === 1 ? 'message' : 'messages'}
          </span>
        </div>
        <p className="text-xs text-[#525660] dark:text-[#A1A9B8] mt-0.5">
          Simulated incoming messages · Checked automatically
        </p>

        <div
          role="tablist"
          aria-label="Filter by channel"
          className="mt-3 flex items-center gap-1 p-1 bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg overflow-x-auto"
        >
          {FILTERS.map((filter) => {
            const isActive = activeFilter === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onFilterChange(filter.value)}
                className={`min-h-[36px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  isActive
                    ? 'bg-white dark:bg-[#151921] text-[#17191E] dark:text-[#F3F4F6] shadow-xs border border-[#E6E1D8] dark:border-[#2E3646]'
                    : 'text-[#525660] dark:text-[#A1A9B8] hover:text-[#17191E] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex items-center gap-3 text-xs">
          {RESOLUTION_FILTERS.map((resFilter) => {
            const isActive = resolutionFilter === resFilter.value;
            return (
              <button
                key={resFilter.value}
                type="button"
                onClick={() => onResolutionFilterChange(resFilter.value)}
                className={`min-h-[32px] py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded ${
                  isActive
                    ? 'font-semibold text-[#1D4ED8] dark:text-[#60A5FA] underline underline-offset-4'
                    : 'text-[#525660] dark:text-[#A1A9B8] hover:text-[#17191E] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {resFilter.label}
              </button>
            );
          })}
        </div>
      </div>

      {filteredMessages.length === 0 ? (
        <div className="px-4 py-10 text-center">
          <p className="text-sm font-medium text-[#17191E] dark:text-[#F3F4F6]">
            No matching messages
          </p>
          <p className="text-xs text-[#525660] dark:text-[#A1A9B8] mt-1">
            Use the test box above or reset your channel and status filters.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#EFECE6] dark:divide-[#222936]">
          {filteredMessages.map((msg) => {
            const isSelected = msg.id === selectedId;
            const channelMeta = CHANNEL_META[msg.channel];
            const previewText = msg.subject ? `${msg.subject} — ${msg.text}` : msg.text;
            const status = msg.analysis?.status;

            return (
              <li key={msg.id}>
                <button
                  type="button"
                  onClick={() => onSelectMessage(msg.id)}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`w-full text-left px-4 py-3.5 min-h-[72px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8] ${
                    isSelected
                      ? 'bg-[#EFF6FF]/65 dark:bg-[#1E3A8A]/25'
                      : 'bg-white dark:bg-[#151921] hover:bg-[#FAF8F5] dark:hover:bg-[#1C212C]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#525660] dark:text-[#A1A9B8]">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <ChannelIcon
                        channel={msg.channel}
                        className="w-3.5 h-3.5 text-[#525660] dark:text-[#A1A9B8] shrink-0"
                      />
                      <span className="font-medium text-[#17191E] dark:text-[#F3F4F6] shrink-0">
                        {channelMeta.shortLabel}
                      </span>
                      <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#4B5563]">
                        ·
                      </span>
                      <span className="truncate">{msg.sender}</span>
                    </span>
                    <span className="text-[#727782] dark:text-[#7C8596] font-mono-data shrink-0">
                      {msg.receivedAt}
                    </span>
                  </div>

                  <p className="mt-1.5 text-sm text-[#17191E] dark:text-[#F3F4F6] line-clamp-1">
                    {previewText}
                  </p>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                    {msg.analysisState === 'idle' && (
                      <span className="text-[#525660] dark:text-[#A1A9B8]">
                        Tap to check
                      </span>
                    )}

                    {msg.analysisState === 'checking' && (
                      <span className="inline-flex items-center gap-1.5 text-[#525660] dark:text-[#A1A9B8]">
                        <Loader2
                          className="w-3.5 h-3.5 animate-spin text-[#1D4ED8] dark:text-[#60A5FA]"
                          aria-hidden="true"
                        />
                        <span>Checking…</span>
                      </span>
                    )}

                    {msg.analysisState === 'error' && (
                      <span className="inline-flex items-center gap-2 text-[#525660] dark:text-[#A1A9B8]">
                        <span>Check failed</span>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            onRetryMessage(msg.id);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              onRetryMessage(msg.id);
                            }
                          }}
                          className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                        >
                          <RefreshCw className="w-3 h-3" aria-hidden="true" />
                          Retry
                        </span>
                      </span>
                    )}

                    {msg.analysisState === 'done' && msg.analysis && (
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        {status === 'Warning signs found' && (
                          <>
                            <AlertTriangle
                              className="w-3.5 h-3.5 text-[#D97706] dark:text-[#F59E0B] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="font-medium text-[#92400E] dark:text-[#FBBF24] shrink-0">
                              Warning signs found
                            </span>
                          </>
                        )}
                        {status === 'Needs more context' && (
                          <>
                            <HelpCircle
                              className="w-3.5 h-3.5 text-[#525660] dark:text-[#A1A9B8] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="font-medium text-[#17191E] dark:text-[#F3F4F6] shrink-0">
                              Needs more context
                            </span>
                          </>
                        )}
                        {status === 'No clear warning signs' && (
                          <>
                            <ShieldCheck
                              className="w-3.5 h-3.5 text-[#525660] dark:text-[#A1A9B8] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="font-medium text-[#17191E] dark:text-[#F3F4F6] shrink-0">
                              No clear warning signs
                            </span>
                          </>
                        )}
                        <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#4B5563]">
                          ·
                        </span>
                        <span className="text-[#525660] dark:text-[#A1A9B8] truncate">
                          {msg.analysis.scamType}
                        </span>
                      </span>
                    )}

                    {msg.resolution === 'handled' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] shrink-0">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        <span>Handled</span>
                      </span>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
