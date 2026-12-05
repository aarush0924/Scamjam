export type Channel = 'email' | 'sms' | 'whatsapp' | 'call_transcript';

export type VerdictStatus =
  | 'Warning signs found'
  | 'Needs more context'
  | 'No clear warning signs';

export type ResolutionState = 'unresolved' | 'handled';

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
  sourceKind?: 'text' | 'screenshot' | 'audio';
  screenshotPreviewUrl?: string;
  resolution: ResolutionState;
  completedActions: string[];
  analysisState: 'idle' | 'checking' | 'done' | 'error';
  analysis?: ScamAnalysis;
  errorMessage?: string;
  savedCheckId?: string;
}

export interface AnalyzeRequestPayload {
  channel: Channel;
  sender?: string;
  subject?: string;
  text: string;
}

export interface ExtractImageRequestPayload {
  imageBase64: string;
  mimeType: string;
}

export interface TranscribeAudioRequestPayload {
  audioBase64: string;
  mimeType: string;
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

export interface DomainVerificationResult {
  domain: string;
  rootDomain: string;
  isSimulatedDemo: boolean;
  registered: boolean;
  registeredAt?: string;
  ageDays?: number;
  registrar?: string;
  dnsResolves?: boolean;
  severity: 'warning' | 'neutral';
  summary: string;
}

export type TrustedEntryType = 'phone' | 'domain' | 'email';

export interface TrustedEntry {
  id: string;
  entryType: TrustedEntryType;
  label: string;
  value: string;
  safeWordHint: string;
}
