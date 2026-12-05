import { Mail, MessageCircle, MessageSquare, Phone } from 'lucide-react';
import type { Channel } from '../types.ts';

interface ChannelIconProps {
  channel: Channel;
  className?: string;
}

export function ChannelIcon({ channel, className = 'w-4 h-4' }: ChannelIconProps) {
  switch (channel) {
    case 'email':
      return <Mail className={className} aria-hidden="true" />;
    case 'sms':
      return <MessageSquare className={className} aria-hidden="true" />;
    case 'whatsapp':
      return <MessageCircle className={className} aria-hidden="true" />;
    case 'call_transcript':
      return <Phone className={className} aria-hidden="true" />;
  }
}
