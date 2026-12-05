export interface OfficialContactEntry {
  id: string;
  organization: string;
  category: 'Bank' | 'Payment App' | 'Delivery' | 'Government' | 'Tech';
  officialDomain: string;
  officialPhone: string;
  note: string;
  keywords: string[];
}

export const OFFICIAL_DIRECTORY: OfficialContactEntry[] = [
  {
    id: 'chase',
    organization: 'Chase Bank',
    category: 'Bank',
    officialDomain: 'chase.com',
    officialPhone: '1-800-935-9935 (or back of card)',
    note: 'Chase will never ask you to send a security code or wire money to yourself.',
    keywords: ['chase', 'jpmorgan'],
  },
  {
    id: 'bofa',
    organization: 'Bank of America',
    category: 'Bank',
    officialDomain: 'bankofamerica.com',
    officialPhone: '1-800-432-1000 (or back of card)',
    note: 'Never verify an alert through a text link; open the Mobile Banking app directly.',
    keywords: ['bank of america', 'bofa'],
  },
  {
    id: 'wellsfargo',
    organization: 'Wells Fargo',
    category: 'Bank',
    officialDomain: 'wellsfargo.com',
    officialPhone: '1-800-869-3557 (or back of card)',
    note: 'Legitimate fraud alerts do not demand gift cards, wire transfers, or PIN codes.',
    keywords: ['wells fargo', 'wellsfargo'],
  },
  {
    id: 'citi',
    organization: 'Citibank',
    category: 'Bank',
    officialDomain: 'citi.com',
    officialPhone: '1-800-374-9700 (or back of card)',
    note: 'Check your card statement inside the official Citi app rather than replying.',
    keywords: ['citi', 'citibank'],
  },
  {
    id: 'paypal',
    organization: 'PayPal',
    category: 'Payment App',
    officialDomain: 'paypal.com',
    officialPhone: '1-888-221-1161',
    note: 'Check invoices and resolution center activity directly inside paypal.com or the app.',
    keywords: ['paypal'],
  },
  {
    id: 'zelle',
    organization: 'Zelle',
    category: 'Payment App',
    officialDomain: 'zellepay.com',
    officialPhone: 'Verify inside your bank’s own mobile app',
    note: 'Zelle transfers to strangers or unverified contacts usually cannot be reversed.',
    keywords: ['zelle'],
  },
  {
    id: 'venmo',
    organization: 'Venmo',
    category: 'Payment App',
    officialDomain: 'venmo.com',
    officialPhone: '1-855-812-4430',
    note: 'Venmo support will never ask you to pay a fee to unlock or reverse a payment.',
    keywords: ['venmo'],
  },
  {
    id: 'usps',
    organization: 'USPS',
    category: 'Delivery',
    officialDomain: 'usps.com',
    officialPhone: '1-800-275-8777',
    note: 'USPS does not send unsolicited texts asking for redelivery fees or card details.',
    keywords: ['usps', 'postal service'],
  },
  {
    id: 'ups',
    organization: 'UPS',
    category: 'Delivery',
    officialDomain: 'ups.com',
    officialPhone: '1-800-742-5877',
    note: 'Track packages by entering your tracking number directly at ups.com.',
    keywords: ['ups'],
  },
  {
    id: 'fedex',
    organization: 'FedEx',
    category: 'Delivery',
    officialDomain: 'fedex.com',
    officialPhone: '1-800-463-3339',
    note: 'Check delivery notices directly inside fedex.com instead of tapping shortened links.',
    keywords: ['fedex'],
  },
  {
    id: 'irs',
    organization: 'IRS (Internal Revenue Service)',
    category: 'Government',
    officialDomain: 'irs.gov',
    officialPhone: '1-800-829-1040',
    note: 'The IRS initiates contact by postal mail and never demands gift cards, wires, or immediate arrest threats.',
    keywords: ['irs', 'internal revenue', 'tax resolution', 'unpaid tax'],
  },
  {
    id: 'ssa',
    organization: 'Social Security Administration',
    category: 'Government',
    officialDomain: 'ssa.gov',
    officialPhone: '1-800-772-1213',
    note: 'Social Security never suspends your SSN or demands prepaid gift cards to clear a warrant.',
    keywords: ['social security', 'ssn'],
  },
  {
    id: 'amazon',
    organization: 'Amazon',
    category: 'Tech',
    officialDomain: 'amazon.com',
    officialPhone: 'Check Your Orders directly inside the Amazon app',
    note: 'Amazon does not ask you to verify unusual orders by calling a number inside a text or buying gift cards.',
    keywords: ['amazon'],
  },
  {
    id: 'apple',
    organization: 'Apple',
    category: 'Tech',
    officialDomain: 'apple.com',
    officialPhone: '1-800-275-2273',
    note: 'Apple Support will never request gift cards or remote-control software for an iCloud lock.',
    keywords: ['apple', 'icloud'],
  },
  {
    id: 'microsoft',
    organization: 'Microsoft',
    category: 'Tech',
    officialDomain: 'microsoft.com',
    officialPhone: 'support.microsoft.com',
    note: 'Microsoft never displays urgent security alert phone numbers in pop-ups or cold calls.',
    keywords: ['microsoft', 'windows defender'],
  },
];

export interface DirectoryMatch {
  entry: OfficialContactEntry;
  lookalikeHosts: string[];
}

function hostMatchesOfficial(hostname: string, officialDomain: string): boolean {
  const host = hostname.toLowerCase();
  return host === officialDomain || host.endsWith(`.${officialDomain}`);
}

export function matchOfficialDirectory(
  text: string,
  sender: string,
  hostnames: string[]
): DirectoryMatch[] {
  const combined = `${sender} ${text}`.toLowerCase();
  const matches: DirectoryMatch[] = [];

  for (const entry of OFFICIAL_DIRECTORY) {
    const keywordHit = entry.keywords.some((kw) => {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(combined);
    });

    const lookalikeHosts = hostnames.filter((host) => {
      if (hostMatchesOfficial(host, entry.officialDomain)) return false;
      return entry.keywords.some((kw) =>
        host.toLowerCase().includes(kw.replace(/\s+/g, ''))
      );
    });

    if (keywordHit || lookalikeHosts.length > 0) {
      matches.push({ entry, lookalikeHosts });
    }
  }

  return matches;
}
