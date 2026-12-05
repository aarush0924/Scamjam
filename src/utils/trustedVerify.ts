import type { Channel, MonitorMessage, TrustedEntry } from '../types.ts';
import { inspectLinksInText } from './linkInspection.ts';

export interface AllowlistMatchResult {
  matchedEntries: TrustedEntry[];
  extractedEmail?: string;
  extractedPhone?: string;
  extractedHosts: string[];
  shouldPromptVerification: boolean;
}

function normalizePhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length > 10 && digits.startsWith('1') ? digits.slice(1) : digits;
}

function normalizeDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split(':')[0];
}

export function evaluateTrustedContactContext(
  message: MonitorMessage,
  allowlist: TrustedEntry[]
): AllowlistMatchResult {
  const emailMatch = message.sender.match(
    /[A-Z0-9._%+-]+@([A-Z0-9.-]+\.[A-Z]{2,})/i
  );
  const extractedEmail = emailMatch ? emailMatch[0].toLowerCase() : undefined;
  const senderDomain = emailMatch ? emailMatch[1].toLowerCase() : undefined;

  const senderDigits = normalizePhoneDigits(message.sender);
  const extractedPhone = senderDigits.length >= 7 ? senderDigits : undefined;

  const linkFindings = inspectLinksInText(message.text);
  const extractedHosts = linkFindings
    .map((f) => normalizeDomain(f.hostname))
    .filter(Boolean);

  const matchedEntries = allowlist.filter((entry) => {
    if (entry.entryType === 'phone') {
      const target = normalizePhoneDigits(entry.value);
      return Boolean(target && extractedPhone && target === extractedPhone);
    }
    if (entry.entryType === 'email') {
      return Boolean(
        extractedEmail && entry.value.trim().toLowerCase() === extractedEmail
      );
    }
    if (entry.entryType === 'domain') {
      const trustedHost = normalizeDomain(entry.value);
      if (!trustedHost) return false;
      const matchesSenderDomain =
        senderDomain &&
        (senderDomain === trustedHost || senderDomain.endsWith(`.${trustedHost}`));
      const matchesLinkHost = extractedHosts.some(
        (h) => h === trustedHost || h.endsWith(`.${trustedHost}`)
      );
      return Boolean(matchesSenderDomain || matchesLinkHost);
    }
    return false;
  });

  const scamType = (message.analysis?.scamType ?? '').toLowerCase();
  const isImpersonationText =
    scamType.includes('family') ||
    scamType.includes('bank') ||
    scamType.includes('government') ||
    scamType.includes('tax') ||
    message.channel === 'whatsapp' ||
    message.channel === 'call_transcript' ||
    /\b(mom|dad|new number|spare number|locked out|frozen|warrant|officer)\b/i.test(
      message.text
    );

  return {
    matchedEntries,
    extractedEmail,
    extractedPhone,
    extractedHosts,
    shouldPromptVerification:
      isImpersonationText ||
      message.analysis?.status === 'Warning signs found' ||
      message.analysis?.status === 'Needs more context',
  };
}

export function suggestEntryFromMessage(message: MonitorMessage): {
  entryType: TrustedEntry['entryType'];
  value: string;
  label: string;
} {
  const emailMatch = message.sender.match(
    /[A-Z0-9._%+-]+@([A-Z0-9.-]+\.[A-Z]{2,})/i
  );
  if (emailMatch) {
    if (message.channel === 'email') {
      return {
        entryType: 'domain',
        value: emailMatch[1].toLowerCase(),
        label: emailMatch[1].toLowerCase(),
      };
    }
    return {
      entryType: 'email',
      value: emailMatch[0].toLowerCase(),
      label: emailMatch[0].toLowerCase(),
    };
  }
  const digits = message.sender.replace(/\D/g, '');
  if (digits.length >= 7) {
    return {
      entryType: 'phone',
      value: message.sender.trim().slice(0, 120),
      label: message.channel === ('whatsapp' as Channel) ? 'Trusted Contact' : 'Verified Number',
    };
  }
  return {
    entryType: 'domain',
    value: '',
    label: '',
  };
}
