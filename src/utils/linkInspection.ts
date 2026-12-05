import type { Channel } from '../types.ts';

export interface LinkFinding {
  rawUrl: string;
  defangedUrl: string;
  hostname: string;
  flags: string[];
  severity: 'warning' | 'neutral';
}

export interface SenderInspection {
  sender: string;
  domainOrNumber: string;
  notes: string[];
  hasRiskSignal: boolean;
}

const URL_EXTRACT_REGEX =
  /\b((?:https?:\/\/|www\.)[^\s<>()]+|(?:[a-z0-9-]+\.)+(?:com|net|org|edu|gov|io|co|info|biz|us|uk|ca|invalid|example)(?:\/[^\s<>()]*)?)/gi;

const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'ow.ly',
  'rb.gy',
  'is.gd',
  'tiny.cc',
  'buff.ly',
  'cutt.ly',
  'shorturl.at',
]);

const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'aol.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
]);

export function defangUrl(url: string): string {
  return url
    .replace(/^https?:\/\//i, (proto) => proto.replace('http', 'hxxp'))
    .replace(/\./g, '[.]');
}

export function inspectLinksInText(text: string): LinkFinding[] {
  const seen = new Set<string>();
  const findings: LinkFinding[] = [];

  URL_EXTRACT_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = URL_EXTRACT_REGEX.exec(text)) !== null) {
    if (match.index > 0 && text[match.index - 1] === '@') {
      continue;
    }
    const raw = match[0].replace(/[.,!?;:)"']+$/, '');
    if (!raw || seen.has(raw.toLowerCase())) continue;
    seen.add(raw.toLowerCase());

    const flags: string[] = [];
    let hostname = '';

    try {
      const parseTarget = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      const parsed = new URL(parseTarget);
      hostname = parsed.hostname.toLowerCase();

      if (/^http:\/\//i.test(raw)) {
        flags.push('Uses unencrypted HTTP instead of HTTPS');
      }
      if (SHORTENER_DOMAINS.has(hostname)) {
        flags.push('Shortened link hides the true destination website');
      }
      if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) {
        flags.push('Points to a raw IP address instead of a named domain');
      }
      if (hostname.includes('xn--')) {
        flags.push('Uses Punycode characters that can imitate lookalike letters');
      }
      if (parsed.username || parsed.password || raw.includes('@')) {
        flags.push('Contains an "@" symbol inside the URL path');
      }
      const hyphenCount = (hostname.match(/-/g) || []).length;
      const labelCount = hostname.split('.').length;
      if (hyphenCount >= 2 || labelCount >= 4) {
        flags.push(
          'Multi-hyphen or multi-subdomain address commonly used in lookalike sites'
        );
      }
      if (
        /(verify|secure|login|account|update|confirm|unlock|support)/i.test(
          hostname
        )
      ) {
        flags.push('Domain includes account/login keywords rather than a main brand root');
      }
    } catch {
      flags.push('Malformed or unusual web address format');
    }

    findings.push({
      rawUrl: raw,
      defangedUrl: defangUrl(raw),
      hostname: hostname || raw,
      flags:
        flags.length > 0
          ? flags
          : ['Static format looks standard, though domain ownership cannot be verified automatically'],
      severity: flags.length > 0 ? 'warning' : 'neutral',
    });
  }

  return findings;
}

export function inspectSender(sender: string, channel: Channel, text: string): SenderInspection {
  const trimmed = sender.trim();
  const notes: string[] = [];
  let domainOrNumber = trimmed;
  let hasRiskSignal = false;

  const emailMatch = trimmed.match(/[A-Z0-9._%+-]+@([A-Z0-9.-]+\.[A-Z]{2,})/i);
  if (emailMatch) {
    const domain = emailMatch[1].toLowerCase();
    domainOrNumber = domain;
    if (FREE_WEBMAIL_DOMAINS.has(domain)) {
      notes.push(`Sent from a free webmail provider (${domain})`);
      if (/\b(bank|metro|irs|tax|support|security|account|parcel|delivery)\b/i.test(text)) {
        notes.push('Organizations and banks normally use their own domain, not free webmail');
        hasRiskSignal = true;
      }
    } else if (domain.includes('example') || domain.includes('invalid')) {
      notes.push(`Simulated demo domain (${domain})`);
    } else {
      notes.push(`Sender email domain: ${domain}`);
    }
  } else {
    const phoneDigits = trimmed.replace(/\D/g, '');
    if (phoneDigits.length >= 7) {
      domainOrNumber = trimmed;
      if (channel === 'call_transcript') {
        notes.push('Caller ID numbers can be spoofed to resemble official agencies or banks');
        hasRiskSignal = true;
      } else if (/unknown|spare|friend/i.test(text)) {
        notes.push('Message claims the sender is using a new or unfamiliar number');
        hasRiskSignal = true;
      } else {
        notes.push('Verify this number against the official number saved in your contacts or on your card');
      }
    } else {
      notes.push('Display name alone does not confirm who sent this message');
    }
  }

  return {
    sender: trimmed,
    domainOrNumber,
    notes,
    hasRiskSignal,
  };
}
