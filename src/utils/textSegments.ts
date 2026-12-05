import type { EvidenceItem } from '../types.ts';

export interface TextSegment {
  type: 'plain' | 'evidence';
  text: string;
  evidence?: EvidenceItem;
  evidenceIndex?: number;
}

export interface LinkToken {
  type: 'text' | 'inactive-link';
  value: string;
}

const URL_PATTERN = /\b((?:https?:\/\/|www\.)[^\s<>()]+|(?:[a-z0-9-]+\.)+(?:com|net|org|edu|gov|io|co|info|biz|us|uk|ca|invalid|example)(?:\/[^\s<>()]*)?)/gi;

/**
 * Defense-in-depth client-side verification: guarantees quotes are only rendered
 * if they appear verbatim at the reported slice (or substring) of messageText.
 */
export function verifyEvidenceAgainstMessage(
  messageText: string,
  evidence: EvidenceItem[] | undefined
): EvidenceItem[] {
  if (!evidence || evidence.length === 0) return [];

  const verified: EvidenceItem[] = [];
  const usedRanges: Array<{ start: number; end: number }> = [];

  for (const item of evidence) {
    if (verified.length >= 3) break;
    if (!item.quote || item.quote.trim().length < 3) continue;

    let start = item.startIndex;
    let end = item.endIndex;

    const sliceMatches =
      typeof start === 'number' &&
      typeof end === 'number' &&
      start >= 0 &&
      end <= messageText.length &&
      end > start &&
      messageText.slice(start, end) === item.quote;

    if (!sliceMatches) {
      const idx = messageText.indexOf(item.quote);
      if (idx === -1) continue;
      start = idx;
      end = idx + item.quote.length;
    }

    const overlaps = usedRanges.some((r) => start < r.end && end > r.start);
    if (overlaps) continue;

    usedRanges.push({ start, end });
    verified.push({
      ...item,
      startIndex: start,
      endIndex: end,
    });
  }

  return verified.sort((a, b) => a.startIndex - b.startIndex);
}

export function buildMessageSegments(
  messageText: string,
  verifiedEvidence: EvidenceItem[]
): TextSegment[] {
  if (verifiedEvidence.length === 0) {
    return [{ type: 'plain', text: messageText }];
  }

  const segments: TextSegment[] = [];
  let cursor = 0;

  verifiedEvidence.forEach((ev, idx) => {
    if (ev.startIndex > cursor) {
      segments.push({
        type: 'plain',
        text: messageText.slice(cursor, ev.startIndex),
      });
    }
    segments.push({
      type: 'evidence',
      text: messageText.slice(ev.startIndex, ev.endIndex),
      evidence: ev,
      evidenceIndex: idx + 1,
    });
    cursor = ev.endIndex;
  });

  if (cursor < messageText.length) {
    segments.push({
      type: 'plain',
      text: messageText.slice(cursor),
    });
  }

  return segments;
}

export function tokenizeInactiveLinks(text: string): LinkToken[] {
  const tokens: LinkToken[] = [];
  URL_PATTERN.lastIndex = 0;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = URL_PATTERN.exec(text)) !== null) {
    const matchStart = match.index;
    const rawMatch = match[0];

    if (matchStart > 0 && text[matchStart - 1] === '@') {
      continue;
    }

    // Strip trailing sentence punctuation that shouldn't be treated as part of the URL
    const trimmedMatch = rawMatch.replace(/[.,!?;:)"']+$/, '');
    const matchEnd = matchStart + trimmedMatch.length;

    if (matchStart > lastIndex) {
      tokens.push({
        type: 'text',
        value: text.slice(lastIndex, matchStart),
      });
    }

    if (trimmedMatch.length > 0) {
      tokens.push({
        type: 'inactive-link',
        value: trimmedMatch,
      });
    }

    lastIndex = matchEnd;
    URL_PATTERN.lastIndex = matchEnd;
  }

  if (lastIndex < text.length) {
    tokens.push({
      type: 'text',
      value: text.slice(lastIndex),
    });
  }

  return tokens;
}
