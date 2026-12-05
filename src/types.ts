export type Channel = 'email' | 'sms' | 'whatsapp' | 'call_transcript';

export type VerdictStatus =
  | 'Warning signs found'
  | 'Needs more context'
  | 'No clear warning signs';

export interface EvidenceItem {
  id: string;
  quote: string;
  whatItAsks: string;
  reason: string;
  startIndex: number;
  endIndex: number;
}

export interface ScamAnalysis {
  status: VerdictStatus;
  scamType: string;
  nextStep: string;
  cautionNote: string;
  evidence: EvidenceItem[];
}

export interface MonitorMessage {
  id: string;
  channel: Channel;
  sender: string;
  subject?: string;
  text: string;
  receivedAt: string;
  analysisState: 'checking' | 'done' | 'error';
  analysis?: ScamAnalysis;
  errorMessage?: string;
}

export interface AnalyzeRequestPayload {
  channel: Channel;
  sender?: string;
  subject?: string;
  text: string;
}

export interface OneClickExample {
  id: string;
  buttonLabel: string;
  channel: Channel;
  sender: string;
  subject?: string;
  text: string;
}

export type ThemeMode = 'light' | 'dark';

export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  error?: boolean;
}

export interface ChatRequestPayload {
  messages: Array<{ role: 'user' | 'assistant'; text: string }>;
  activeMessage?: {
    channel: Channel;
    sender: string;
    subject?: string;
    text: string;
    status?: VerdictStatus;
    scamType?: string;
    nextStep?: string;
  };
}
