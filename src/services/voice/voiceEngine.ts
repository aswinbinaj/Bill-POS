import type { ParseResult, Product } from '../../types';
import { parseVoiceCommand } from './commandParser';

/**
 * Abstraction interface for voice command parsing.
 * Swap `ruleBasedVoiceParser` with a Whisper / Gemini AI Edge Function adapter
 * after backend integration without rewriting any POS UI components.
 */
export interface VoiceCommandParser {
  readonly providerName: string;
  parse(transcript: string, products: Product[]): Promise<ParseResult> | ParseResult;
}

export const ruleBasedVoiceParser: VoiceCommandParser = {
  providerName: 'Local Rule-Based Parser (v1)',
  parse(transcript: string, products: Product[]): ParseResult {
    return parseVoiceCommand(transcript, products);
  },
};
