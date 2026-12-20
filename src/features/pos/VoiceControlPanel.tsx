import React from 'react';
import {
  Mic,
  MicOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Send,
  Volume2,
  AlertTriangle,
  Repeat,
} from 'lucide-react';
import type { ParseResult, VoiceLanguage, VoiceStatus } from '../../types';
import type { PendingVoiceConfirmation } from '../../hooks/useVoiceRecognition';
import { Button, Input } from '../../components/ui';
import { cn } from '../../utils/cn';

interface VoiceControlPanelProps {
  status: VoiceStatus;
  isListening: boolean;
  handsFree: boolean;
  onHandsFreeChange: (next: boolean) => void;
  language: VoiceLanguage;
  onLanguageChange: (lang: VoiceLanguage) => void;
  onToggleListening: () => void;
  interimTranscript: string;
  transcriptInput: string;
  onTranscriptInputChange: (val: string) => void;
  onSubmitTranscript: (text: string) => void;
  statusMessage: string;
  lastResult: ParseResult | null;
  pendingConfirmation: PendingVoiceConfirmation | null;
  onConfirmPending: () => void;
  onCancelPending: () => void;
  hasCartItems: boolean;
}

const EXAMPLE_COMMANDS_EN_EMPTY = [
  '1 kg apple and 2 kg orange',
  'Half kg grapes',
  '250 grams mango',
  '1 dozen lemon',
];

const EXAMPLE_COMMANDS_EN_ACTIVE = [
  'Half kg grapes',
  'Change orange to 3 kg',
  'Discount 10 percent',
  'Hold bill',
  'Checkout',
];

const EXAMPLE_COMMANDS_ML = [
  'രണ്ട് കിലോ ഓറഞ്ച്',
  'അര കിലോ മുന്തിരി',
  'കാൽ കിലോ ആപ്പിൾ',
  'ചെക്ക് ഔട്ട്',
];

export function VoiceControlPanel({
  status,
  isListening,
  handsFree,
  onHandsFreeChange,
  language,
  onLanguageChange,
  onToggleListening,
  interimTranscript,
  transcriptInput,
  onTranscriptInputChange,
  onSubmitTranscript,
  statusMessage,
  lastResult,
  pendingConfirmation,
  onConfirmPending,
  onCancelPending,
  hasCartItems,
}: VoiceControlPanelProps) {
  const examples =
    language === 'ml-IN'
      ? EXAMPLE_COMMANDS_ML
      : hasCartItems
      ? EXAMPLE_COMMANDS_EN_ACTIVE
      : EXAMPLE_COMMANDS_EN_EMPTY;

  const statusMeta: Record<VoiceStatus, { label: string; badgeClass: string; icon: React.ReactNode }> = {
    ready: {
      label: 'Ready to listen',
      badgeClass: 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]',
      icon: <Volume2 className="w-4 h-4" />,
    },
    listening: {
      label: handsFree ? 'Hands-free listening' : 'Listening...',
      badgeClass: 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]',
      icon: <Mic className="w-4 h-4" />,
    },
    processing: {
      label: 'Processing command',
      badgeClass: 'bg-[#E0F2FE] text-[#075985] border-[#7DD3FC]',
      icon: <Loader2 className="w-4 h-4 animate-spin" />,
    },
    added: {
      label: 'Command applied',
      badgeClass: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
    unrecognised: {
      label: 'Command not recognised',
      badgeClass: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]',
      icon: <AlertTriangle className="w-4 h-4" />,
    },
    service_unavailable: {
      label: 'Speech service unreachable',
      badgeClass: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]',
      icon: <AlertCircle className="w-4 h-4" />,
    },
    permission_denied: {
      label: 'Microphone denied',
      badgeClass: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]',
      icon: <AlertCircle className="w-4 h-4" />,
    },
    unsupported: {
      label: 'Browser not supported',
      badgeClass: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]',
      icon: <AlertCircle className="w-4 h-4" />,
    },
  };

  const meta = statusMeta[status];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (transcriptInput.trim()) {
      onSubmitTranscript(transcriptInput.trim());
    }
  };

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg p-3.5 shrink-0">
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5">
        {/* Mic + Status */}
        <div className="flex flex-wrap items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onToggleListening}
            aria-label={isListening ? 'Stop listening' : 'Start listening'}
            className={cn(
              'min-h-[50px] px-4 rounded-lg font-semibold text-[15px] flex items-center justify-center gap-2 transition-colors shrink-0 border w-full sm:w-auto',
              isListening
                ? 'bg-[#DC2626] text-white border-[#DC2626] hover:bg-[#B91C1C]'
                : 'bg-[#15803D] text-white border-[#15803D] hover:bg-[#166534]'
            )}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            <span>{isListening ? 'Stop Mic (F2)' : 'Hands-Free (F2)'}</span>
          </button>

          <div className="min-w-[160px] flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[13px] font-medium border whitespace-nowrap',
                  meta.badgeClass
                )}
              >
                {meta.icon}
                {meta.label}
              </span>
              <button
                type="button"
                onClick={() => onHandsFreeChange(!handsFree)}
                title="Toggle auto-continue hands-free listening"
                className={cn(
                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-medium border transition-colors whitespace-nowrap',
                  handsFree
                    ? 'bg-[#F0FDF4] text-[#15803D] border-[#86EFAC]'
                    : 'bg-[#F8FAFC] text-[#64748B] border-[#CBD5E1]'
                )}
              >
                <Repeat className="w-3 h-3" />
                {handsFree ? 'Auto-loop ON' : 'Single shot'}
              </button>
            </div>
            <p className="text-[13px] text-[#64748B] mt-1 leading-snug">
              {interimTranscript ? (
                <span className="text-[#15803D] font-medium">“{interimTranscript}”</span>
              ) : (
                statusMessage
              )}
            </p>
          </div>
        </div>

        {/* Language Toggle */}
        <div
          className="grid grid-cols-2 sm:inline-flex rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-0.5 shrink-0 w-full sm:w-auto"
          role="group"
          aria-label="Voice language"
        >
          <button
            type="button"
            onClick={() => onLanguageChange('en-IN')}
            className={cn(
              'min-h-[38px] px-3 rounded-md text-[14px] font-medium transition-colors',
              language === 'en-IN'
                ? 'bg-[#15803D] text-white'
                : 'text-[#334155] hover:text-[#111827]'
            )}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('ml-IN')}
            className={cn(
              'min-h-[38px] px-3 rounded-md text-[14px] font-medium transition-colors',
              language === 'ml-IN'
                ? 'bg-[#15803D] text-white'
                : 'text-[#334155] hover:text-[#111827]'
            )}
          >
            മലയാളം
          </button>
        </div>
      </div>

      {/* Editable Fallback Transcription Input */}
      <form onSubmit={handleSubmit} className="mt-2.5 flex gap-2">
        <Input
          value={transcriptInput}
          onChange={(e) => onTranscriptInputChange(e.target.value)}
          placeholder={
            language === 'ml-IN'
              ? 'Speak or type: രണ്ട് കിലോ ഓറഞ്ച്, ചെക്ക് ഔട്ട്, ക്യാഷ്, ശരി'
              : 'Speak or type: “1 kg apple”, “Checkout”, “UPI”, “Received 500”, “Confirm”'
          }
          aria-label="Voice command transcription input"
          className="text-[14px] min-h-[42px]"
        />
        <Button type="submit" variant="outline" className="shrink-0 px-3.5 min-h-[42px]">
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Apply</span>
        </Button>
      </form>

      {/* Quick Test Phrases */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="text-[12px] text-[#64748B] shrink-0">Try saying:</span>
        {examples.map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => {
              onTranscriptInputChange(phrase);
              onSubmitTranscript(phrase);
            }}
            className="text-[12px] px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:bg-[#DCFCE7] hover:border-[#86EFAC] hover:text-[#166534] whitespace-nowrap shrink-0 transition-colors min-h-[28px]"
          >
            {phrase}
          </button>
        ))}
      </div>

      {/* Ambiguity / Clarification notes */}
      {lastResult && (lastResult.ambiguousNotes.length > 0 || lastResult.unrecognisedSegments.length > 0) && (
        <div className="mt-2 rounded-md bg-[#FEF3C7] border border-[#FDE68A] px-3 py-2 text-[13px] text-[#92400E] space-y-0.5">
          {lastResult.ambiguousNotes.map((note, i) => (
            <div key={i}>{note}</div>
          ))}
          {lastResult.unrecognisedSegments.length > 0 && (
            <div>
              Could not match: <span className="font-medium">{lastResult.unrecognisedSegments.join(', ')}</span>
            </div>
          )}
        </div>
      )}

      {/* Confirmation for destructive voice commands */}
      {pendingConfirmation && (
        <div className="mt-2 rounded-md bg-[#FEE2E2] border border-[#FCA5A5] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[14px] font-medium text-[#991B1B]">
            {pendingConfirmation.description}
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={onCancelPending}>
              Cancel
            </Button>
            <Button size="sm" variant="danger" onClick={onConfirmPending}>
              Confirm
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
