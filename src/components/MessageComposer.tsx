import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
} from 'react';
import { FileAudio, ImagePlus, Loader2, Mic, Send, Square } from 'lucide-react';
import { CHANNEL_META, ONE_CLICK_EXAMPLES } from '../data/examples.ts';
import type { Channel, OneClickExample } from '../types.ts';

interface MessageComposerProps {
  channelSignal?: { channel: Channel; seq: number } | null;
  onSendMessage: (payload: {
    channel: Channel;
    sender: string;
    subject?: string;
    text: string;
    sourceKind?: 'text' | 'screenshot' | 'audio';
    screenshotPreviewUrl?: string;
  }) => void;
}

const CHANNEL_OPTIONS: Channel[] = ['sms', 'email', 'whatsapp', 'call_transcript'];

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export function MessageComposer({
  channelSignal,
  onSendMessage,
}: MessageComposerProps) {
  const [channel, setChannel] = useState<Channel>('sms');
  const [text, setText] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [mediaBusyLabel, setMediaBusyLabel] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);

  useEffect(() => {
    if (channelSignal) {
      setChannel(channelSignal.channel);
    }
  }, [channelSignal]);

  useEffect(() => {
    return () => {
      mediaRecorderRef.current?.stop();
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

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
      sourceKind: 'text',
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
      sourceKind: 'text',
    });
  }

  async function processScreenshotFile(file: File) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setValidationError('Please choose a PNG, JPEG, or WebP screenshot.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setValidationError('Screenshot is too large. Keep images under 5 MB.');
      return;
    }

    setValidationError(null);
    setMediaBusyLabel('Reading screenshot…');

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await fetch('/api/extract-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: file.type,
        }),
      });

      const data = (await res.json()) as {
        extractedText?: string;
        suggestedChannel?: Channel;
        suggestedSender?: string;
        hasQrCode?: boolean;
        error?: string;
      };

      if (!res.ok || !data.extractedText) {
        throw new Error(data.error || 'Could not extract text from screenshot.');
      }

      const detectedChannel = data.suggestedChannel ?? channel;
      setChannel(detectedChannel);
      onSendMessage({
        channel: detectedChannel,
        sender: data.suggestedSender || 'Screenshot upload',
        subject: data.hasQrCode
          ? 'Uploaded screenshot (QR code detected)'
          : 'Uploaded screenshot',
        text: data.extractedText,
        sourceKind: 'screenshot',
        screenshotPreviewUrl: dataUrl,
      });
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Could not read screenshot.'
      );
    } finally {
      setMediaBusyLabel(null);
    }
  }

  async function processAudioBlob(blob: Blob, mimeType: string, label: string) {
    if (blob.size > 7 * 1024 * 1024) {
      setValidationError('Audio clip is too large. Keep recordings under 7 MB.');
      return;
    }

    setValidationError(null);
    setMediaBusyLabel(label);

    try {
      const dataUrl = await readFileAsDataUrl(blob);
      const res = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: dataUrl,
          mimeType,
        }),
      });

      const data = (await res.json()) as { transcript?: string; error?: string };
      if (!res.ok || !data.transcript) {
        throw new Error(data.error || 'Could not transcribe audio.');
      }

      setChannel('call_transcript');
      onSendMessage({
        channel: 'call_transcript',
        sender: 'Audio voicemail / call recording',
        subject: 'Transcribed phone audio',
        text: data.transcript,
        sourceKind: 'audio',
      });
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Could not transcribe audio.'
      );
    } finally {
      setMediaBusyLabel(null);
    }
  }

  function handleImageInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void processScreenshotFile(file);
    }
  }

  function handleAudioInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      const mime = file.type || 'audio/mp3';
      void processAudioBlob(file, mime, 'Transcribing audio…');
    }
  }

  function handleTextareaPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const items = event.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          event.preventDefault();
          void processScreenshotFile(file);
          return;
        }
      }
    }
  }

  async function toggleRecording() {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setValidationError(
        'Audio recording is not supported in this browser. Upload an audio file or paste a transcript instead.'
      );
      return;
    }

    setValidationError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        const mime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(recordedChunksRef.current, { type: mime });
        recordedChunksRef.current = [];
        if (blob.size > 0) {
          void processAudioBlob(blob, mime, 'Transcribing recording…');
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setValidationError(
        'Microphone access was denied. You can upload a voicemail file or paste the call transcript.'
      );
    }
  }

  const isMediaBusy = Boolean(mediaBusyLabel);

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
              disabled={isMediaBusy}
              onClick={() => handleExampleClick(example)}
              className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg hover:bg-[#F3EFE9] dark:hover:bg-[#232936] hover:border-[#D5CEC2] dark:hover:border-[#364052] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] dark:focus-visible:ring-[#3B82F6]"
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
            onPaste={handleTextareaPaste}
            onChange={(e) => {
              setText(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Paste text, paste a screenshot, or upload a voicemail below…"
            className="w-full px-3 py-2.5 text-sm leading-relaxed text-[#17191E] dark:text-[#F3F4F6] placeholder:text-[#727782] dark:placeholder:text-[#7C8596] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg resize-y min-h-[84px] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:focus-visible:ring-[#3B82F6] focus:border-[#1D4ED8]"
          />
          {validationError && (
            <p className="mt-1.5 text-xs text-[#92400E] dark:text-[#FBBF24]" role="alert">
              {validationError}
            </p>
          )}
          {mediaBusyLabel && (
            <p
              className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#525660] dark:text-[#A1A9B8]"
              aria-live="polite"
            >
              <Loader2
                className="w-3.5 h-3.5 animate-spin text-[#1D4ED8] dark:text-[#60A5FA]"
                aria-hidden="true"
              />
              <span>{mediaBusyLabel}</span>
            </p>
          )}
        </div>

        {/* Screenshot & audio input triggers */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleImageInputChange}
            className="hidden"
          />
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/mp3,audio/mpeg,audio/wav,audio/webm,audio/ogg,audio/mp4,audio/m4a"
            onChange={handleAudioInputChange}
            className="hidden"
          />

          <button
            type="button"
            disabled={isMediaBusy || isRecording}
            onClick={() => imageInputRef.current?.click()}
            className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg hover:bg-[#F3EFE9] dark:hover:bg-[#232936] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Screenshot</span>
          </button>

          <button
            type="button"
            disabled={isMediaBusy || isRecording}
            onClick={() => audioInputRef.current?.click()}
            className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg hover:bg-[#F3EFE9] dark:hover:bg-[#232936] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <FileAudio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Audio file</span>
          </button>

          <button
            type="button"
            disabled={isMediaBusy}
            onClick={() => void toggleRecording()}
            className={`min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
              isRecording
                ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border-[#1D4ED8] dark:border-[#60A5FA] text-[#1D4ED8] dark:text-[#93C5FD]'
                : 'text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#232936]'
            } disabled:opacity-50`}
          >
            {isRecording ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Stop recording</span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dictate call</span>
              </>
            )}
          </button>
        </div>

        <button
          type="submit"
          disabled={isMediaBusy || isRecording}
          className="w-full min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] disabled:opacity-50 active:scale-[0.99] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#151921]"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>Send test message</span>
        </button>
      </form>
    </section>
  );
}
