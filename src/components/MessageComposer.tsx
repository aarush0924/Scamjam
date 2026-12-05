import { useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { CHANNEL_META, ONE_CLICK_EXAMPLES } from '../data/examples.ts';
import type { Channel, OneClickExample } from '../types.ts';

interface MessageComposerProps {
  onSendMessage: (payload: {
    channel: Channel;
    sender: string;
    subject?: string;
    text: string;
  }) => void;
}

const CHANNEL_OPTIONS: Channel[] = ['sms', 'email', 'whatsapp', 'call_transcript'];

export function MessageComposer({ onSendMessage }: MessageComposerProps) {
  const [channel, setChannel] = useState<Channel>('sms');
  const [text, setText] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setValidationError('Paste or type a message to check first.');
      return;
    }
    setValidationError(null);
    onSendMessage({
      channel,
      sender: CHANNEL_META[channel].defaultSender,
      subject:
        channel === 'email'
          ? 'Simulated incoming email'
          : channel === 'call_transcript'
            ? 'Simulated call transcript'
            : undefined,
      text: trimmed,
    });
    setText('');
  }

  function handleExampleClick(example: OneClickExample) {
    setValidationError(null);
    setChannel(example.channel);
    setText('');
    onSendMessage({
      channel: example.channel,
      sender: example.sender,
      subject: example.subject,
      text: example.text,
    });
  }

  return (
    <section
      aria-label="Send a test message"
      className="bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-4"
    >
      <div className="mb-3">
        <p className="text-xs font-medium text-[#525660] dark:text-[#A1A9B8] mb-2">
          Try a one-click example
        </p>
        <div className="flex flex-wrap gap-2">
          {ONE_CLICK_EXAMPLES.map((example) => (
            <button
              key={example.id}
              type="button"
              onClick={() => handleExampleClick(example)}
              className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg hover:bg-[#F3EFE9] dark:hover:bg-[#232936] hover:border-[#D5CEC2] dark:hover:border-[#364052] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] dark:focus-visible:ring-[#3B82F6]"
            >
              {example.buttonLabel}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 pt-3 border-t border-[#EFECE6] dark:border-[#222936]"
      >
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="test-channel-select"
            className="text-xs font-medium text-[#525660] dark:text-[#A1A9B8] shrink-0"
          >
            Channel
          </label>
          <select
            id="test-channel-select"
            value={channel}
            onChange={(e) => setChannel(e.target.value as Channel)}
            className="min-h-[40px] flex-1 max-w-[230px] px-3 py-1.5 text-sm text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:focus:ring-[#3B82F6] focus:border-[#1D4ED8]"
          >
            {CHANNEL_OPTIONS.map((ch) => (
              <option key={ch} value={ch}>
                {CHANNEL_META[ch].label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="test-message-input" className="sr-only">
            Message or transcript text
          </label>
          <textarea
            id="test-message-input"
            rows={3}
            maxLength={4000}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Paste a suspicious text, email, WhatsApp message, or call transcript…"
            className="w-full px-3 py-2.5 text-sm leading-relaxed text-[#17191E] dark:text-[#F3F4F6] placeholder:text-[#727782] dark:placeholder:text-[#7C8596] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg resize-y min-h-[84px] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:focus-visible:ring-[#3B82F6] focus:border-[#1D4ED8]"
          />
          {validationError && (
            <p className="mt-1.5 text-xs text-[#92400E] dark:text-[#FBBF24]" role="alert">
              {validationError}
            </p>
          )}
        </div>

        <button
          type="submit"
          className="w-full min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] active:scale-[0.99] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#151921]"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>Send test message</span>
        </button>
      </form>
    </section>
  );
}
