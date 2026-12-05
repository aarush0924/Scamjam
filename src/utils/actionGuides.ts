import type { Channel, MonitorMessage } from '../types.ts';
import { defangUrl } from './linkInspection.ts';

export interface ActionChecklistItem {
  id: string;
  label: string;
}

export function getTailoredChecklist(
  scamType: string | undefined,
  channel: Channel,
  status: string | undefined
): ActionChecklistItem[] {
  const normalized = (scamType ?? '').toLowerCase();

  if (status === 'No clear warning signs' || normalized.includes('routine')) {
    return [
      {
        id: 'verify-account',
        label: 'If this order or notice is unexpected, check it inside your official account directly',
      },
      {
        id: 'keep-private',
        label: 'Never share one-time passcodes or payment details unless you initiated the request',
      },
    ];
  }

  if (normalized.includes('bank') || normalized.includes('account')) {
    return [
      {
        id: 'call-card',
        label: 'Call your bank using the official phone number printed on the back of your card',
      },
      {
        id: 'block-no-reply',
        label: 'Do not reply with verification codes; block the sender and delete the message',
      },
      {
        id: 'report-carrier',
        label:
          channel === 'sms'
            ? 'Forward suspicious text messages to 7726 (SPAM) in the US/UK/Canada'
            : 'Report the message as phishing inside your inbox or messaging app',
      },
    ];
  }

  if (normalized.includes('family') || normalized.includes('emergency')) {
    return [
      {
        id: 'call-saved',
        label: 'Call your family member on their saved phone number before sending any money',
      },
      {
        id: 'hold-transfer',
        label: 'Pause any Zelle, Venmo, wire transfer, or gift card request',
      },
      {
        id: 'warn-family',
        label: 'Let other relatives know in case the same unknown number messages them too',
      },
    ];
  }

  if (normalized.includes('delivery') || normalized.includes('package')) {
    return [
      {
        id: 'check-retailer',
        label: 'Open the retailer or carrier app yourself to check tracking instead of tapping links',
      },
      {
        id: 'skip-fees',
        label: 'Reject any request for a small "redelivery" or "customs" card payment',
      },
      {
        id: 'block-report',
        label: 'Block the sender and report the message as junk/phishing',
      },
    ];
  }

  if (normalized.includes('tax') || normalized.includes('government')) {
    return [
      {
        id: 'hang-up',
        label: 'Hang up or stop replying — government agencies never demand prepaid gift cards or instant payment',
      },
      {
        id: 'verify-gov',
        label: 'Look up the agency directly via an official .gov website if you want to double-check',
      },
      {
        id: 'report-ftc',
        label: 'Report impersonation scams at reportfraud.ftc.gov (type the address yourself)',
      },
    ];
  }

  // Fallback for "Other" or any unfamiliar scam category
  return [
    {
      id: 'pause-pay',
      label: 'Hold off on sending money, gift cards, crypto, or sharing security codes',
    },
    {
      id: 'verify-independent',
      label: 'Verify the request independently through a trusted contact, app, or official website',
    },
    {
      id: 'block-sender',
      label: 'Block and report the sender if they use urgency, secrecy, or threats',
    },
  ];
}

export function buildSecondOpinionSummary(
  message: MonitorMessage,
  redactSensitive: boolean
): string {
  let bodyExcerpt = message.text.trim();
  let senderDisplay = message.sender;

  if (redactSensitive) {
    // Defang any URLs so relatives cannot accidentally tap a phishing link
    bodyExcerpt = bodyExcerpt.replace(
      /\bhttps?:\/\/[^\s<>()]+/gi,
      (url) => defangUrl(url)
    );
    // Mask email addresses
    bodyExcerpt = bodyExcerpt.replace(
      /\b([A-Z0-9._%+-]{1,2})[A-Z0-9._%+-]*@([A-Z0-9.-]+\.[A-Z]{2,})/gi,
      '$1***@$2'
    );
    // Mask phone numbers leaving only last 4 digits
    bodyExcerpt = bodyExcerpt.replace(
      /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?(\d{4})\b/g,
      '***-***-$1'
    );
    senderDisplay = senderDisplay
      .replace(
        /\b([A-Z0-9._%+-]{1,2})[A-Z0-9._%+-]*@([A-Z0-9.-]+\.[A-Z]{2,})/gi,
        '$1***@$2'
      )
      .replace(
        /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?(\d{4})\b/g,
        '***-***-$1'
      );
  }

  if (bodyExcerpt.length > 360) {
    bodyExcerpt = `${bodyExcerpt.slice(0, 357)}…`;
  }

  const lines: string[] = [
    `Before You Pay — Second Opinion Summary`,
    `Channel: ${message.channel === 'call_transcript' ? 'Phone call transcript' : message.channel.toUpperCase()}`,
    `Sender: ${senderDisplay}`,
  ];

  if (message.analysis) {
    lines.push(
      `Check result: ${message.analysis.status} (${message.analysis.scamType})`,
      ``,
      `Immediate next step:`,
      message.analysis.nextStep
    );

    if (message.analysis.evidence.length > 0) {
      lines.push(``, `Key phrases flagged:`);
      message.analysis.evidence.forEach((ev, idx) => {
        const quote = redactSensitive
          ? ev.quote.replace(/\bhttps?:\/\/[^\s<>()]+/gi, (u) => defangUrl(u))
          : ev.quote;
        lines.push(`${idx + 1}. "${quote}" — ${ev.whatItAsks}`);
      });
    }
  }

  lines.push(
    ``,
    `Message excerpt:`,
    `"${bodyExcerpt}"`,
    ``,
    `Note: Automated checks cannot guarantee a message is safe. Let's confirm this directly before anyone pays or shares details.`
  );

  return lines.join('\n');
}
