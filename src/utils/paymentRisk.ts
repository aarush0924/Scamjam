export interface PaymentRiskItem {
  id: string;
  methodName: string;
  reversibility: string;
  riskLevel: 'high' | 'moderate' | 'standard';
  guidance: string;
}

interface PaymentRule {
  id: string;
  methodName: string;
  reversibility: string;
  riskLevel: 'high' | 'moderate' | 'standard';
  guidance: string;
  pattern: RegExp;
}

const PAYMENT_RULES: PaymentRule[] = [
  {
    id: 'gift-cards',
    methodName: 'Prepaid gift cards',
    reversibility: 'Irreversible once codes are shared',
    riskLevel: 'high',
    guidance:
      'No legitimate bank, utility, delivery carrier, or government agency accepts payment by gift card.',
    pattern: /\b(gift\s*cards?|prepaid\s*cards?|apple\s*card|google\s*play\s*card|steam\s*card|target\s*card|vanilla\s*visa)\b/i,
  },
  {
    id: 'crypto',
    methodName: 'Cryptocurrency / Bitcoin ATM',
    reversibility: 'Irreversible once broadcast',
    riskLevel: 'high',
    guidance:
      'Crypto transfers and Bitcoin ATM deposits cannot be reversed or disputed once confirmed.',
    pattern: /\b(crypto(?:currency)?|bitcoin|btc|ethereum|eth|usdt|tether|bitcoin\s*atm|wallet\s*address)\b/i,
  },
  {
    id: 'wire',
    methodName: 'Wire transfer',
    reversibility: 'Usually irreversible once settled',
    riskLevel: 'high',
    guidance:
      'Bank wires clear rapidly and are rarely recoverable if sent to an impersonator.',
    pattern: /\b(wire\s*transfer|wire\s*attempt|wire\s*funds?|western\s*union|moneygram|swift)\b/i,
  },
  {
    id: 'p2p',
    methodName: 'Instant bank / P2P transfer (Zelle, Venmo, Cash App)',
    reversibility: 'Limited or no buyer protection for authorized sends',
    riskLevel: 'high',
    guidance:
      'Treat Zelle, Venmo, and Cash App like handing over cash—verify the recipient by calling their known number first.',
    pattern: /\b(zelle|venmo|cash\s*app|cashapp|friends\s*and\s*family)\b/i,
  },
  {
    id: 'otp',
    methodName: 'One-time security code / Verification reply',
    reversibility: 'Can grant immediate account takeover',
    riskLevel: 'high',
    guidance:
      'Never share or reply with a 6-digit login code—even if the sender claims to be your bank stopping fraud.',
    pattern: /\b(6-digit|security\s*code|verification\s*code|one-time\s*passcode|otp|pin\s*code|reply\s*yes)\b/i,
  },
  {
    id: 'card',
    methodName: 'Credit or debit card link',
    reversibility: 'Credit cards offer strongest fraud dispute rights; debit draws directly from checking',
    riskLevel: 'moderate',
    guidance:
      'Never enter card numbers or CVV codes through a link sent inside a text or email; open the merchant site yourself.',
    pattern: /\b(credit\s*card|debit\s*card|card\s*details|redelivery\s*fee|customs\s*fee|card\s*number)\b/i,
  },
];

export function detectPaymentRisks(text: string): PaymentRiskItem[] {
  const detected: PaymentRiskItem[] = [];
  for (const rule of PAYMENT_RULES) {
    if (rule.pattern.test(text)) {
      detected.push({
        id: rule.id,
        methodName: rule.methodName,
        reversibility: rule.reversibility,
        riskLevel: rule.riskLevel,
        guidance: rule.guidance,
      });
    }
  }
  return detected;
}
