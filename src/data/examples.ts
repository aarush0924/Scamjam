import type { Channel, MonitorMessage, OneClickExample } from '../types.ts';

export const CHANNEL_META: Record<
  Channel,
  { label: string; shortLabel: string; defaultSender: string }
> = {
  sms: {
    label: 'SMS',
    shortLabel: 'SMS',
    defaultSender: '+1 (833) 555-0148',
  },
  email: {
    label: 'Email',
    shortLabel: 'Email',
    defaultSender: 'notifications@example-sender.invalid',
  },
  whatsapp: {
    label: 'WhatsApp',
    shortLabel: 'WhatsApp',
    defaultSender: 'Unknown Contact (+1 415-555-0192)',
  },
  call_transcript: {
    label: 'Phone call transcript',
    shortLabel: 'Call transcript',
    defaultSender: 'Caller ID: 1-800-555-0177',
  },
};

export const ONE_CLICK_EXAMPLES: OneClickExample[] = [
  {
    id: 'bank-alert',
    buttonLabel: 'Fake bank alert',
    channel: 'sms',
    sender: '+1 (888) 555-0194',
    text: 'FIRST METRO BANK ALERT: Unusual $1,420.00 wire attempt detected in Miami, FL. Your checking account is temporarily frozen. Verify your identity within 30 minutes to prevent permanent closure: https://firstmetro-verify-secure.example.com/login or reply YES to receive a 6-digit security code.',
  },
  {
    id: 'family-request',
    buttonLabel: 'Urgent family request',
    channel: 'whatsapp',
    sender: '+1 (646) 555-0131',
    text: "Hey Mom, it's Maya. My phone fell and the screen shattered so I'm texting from a friend's spare number. I'm locked out of my banking app and have to pay a $680 repair bill right now before the shop closes. Can you Zelle $680 to my friend's account (alex.t.pay@example.com) and please don't call my old number yet? I'll pay you back tonight.",
  },
  {
    id: 'delivery-update',
    buttonLabel: 'Routine delivery update',
    channel: 'email',
    sender: 'shipping-updates@northstar-parcel.example.com',
    subject: 'Your order #NS-48219 is out for delivery today',
    text: 'Hello, your Northstar Books order #NS-48219 left our local depot at 7:14 AM and is scheduled for delivery today between 1:00 PM and 5:00 PM. No signature or payment is required at the door. You can check status anytime by logging into your Northstar Books account directly.',
  },
];

export function createInitialDemoMessages(): MonitorMessage[] {
  return [
    {
      id: 'demo-bank-sms',
      channel: 'sms',
      sender: '+1 (888) 555-0194',
      text: ONE_CLICK_EXAMPLES[0].text,
      receivedAt: '2m ago',
      sourceKind: 'text',
      resolution: 'unresolved',
      completedActions: [],
      analysisState: 'checking',
    },
    {
      id: 'demo-call-transcript',
      channel: 'call_transcript',
      sender: 'Caller ID: +1 (800) 555-0163',
      subject: 'Recorded voicemail / live call transcript',
      text: 'This is Officer Daniels from the Regional Tax Resolution Unit. A final warrant notice has been filed against your Social Security number for $2,350 in unpaid fees. Do not hang up or speak to an attorney before settling. Stay on the line and purchase two $500 prepaid gift cards to clear the hold immediately.',
      receivedAt: '9m ago',
      sourceKind: 'text',
      resolution: 'unresolved',
      completedActions: [],
      analysisState: 'idle',
    },
    {
      id: 'demo-delivery-email',
      channel: 'email',
      sender: 'shipping-updates@northstar-parcel.example.com',
      subject: ONE_CLICK_EXAMPLES[2].subject,
      text: ONE_CLICK_EXAMPLES[2].text,
      receivedAt: '24m ago',
      sourceKind: 'text',
      resolution: 'unresolved',
      completedActions: [],
      analysisState: 'idle',
    },
  ];
}
