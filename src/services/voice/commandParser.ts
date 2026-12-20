import type { ParsedCommandAction, ParseResult, Product, ProductUnit } from '../../types';
import { roundQty } from '../../utils/money';

const ENGLISH_NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  one: 1,
  a: 1,
  an: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
};

const MALAYALAM_NUMBER_PHRASES: Array<[string, string]> = [
  ['ഒന്നര', '1.5'],
  ['രണ്ടര', '2.5'],
  ['മൂന്നര', '3.5'],
  ['നാലര', '4.5'],
  ['അഞ്ചര', '5.5'],
  ['മുക്കാൽ', '0.75'],
  ['കാൽ', '0.25'],
  ['കാല്‍', '0.25'],
  ['അര', '0.5'],
  ['ഒരു', '1'],
  ['ഒന്ന്', '1'],
  ['ഒന്നു', '1'],
  ['രണ്ട്', '2'],
  ['രണ്ടു', '2'],
  ['മൂന്ന്', '3'],
  ['മൂന്നു', '3'],
  ['നാല്', '4'],
  ['നാലു', '4'],
  ['അഞ്ച്', '5'],
  ['അഞ്ചു', '5'],
  ['ആറ്', '6'],
  ['ആറു', '6'],
  ['ഏഴ്', '7'],
  ['ഏഴു', '7'],
  ['എട്ട്', '8'],
  ['എട്ടു', '8'],
  ['ഒൻപത്', '9'],
  ['ഒമ്പത്', '9'],
  ['പത്ത്', '10'],
  ['പത്തു', '10'],
  ['അഞ്ഞൂറ്', '500'],
  ['ഇരുനൂറ്റമ്പത്', '250'],
  ['നൂറ്', '100'],
  ['നൂറു', '100'],
  ['അമ്പത്', '50'],
  // English compound fractions
  ['three and a half', '3.5'],
  ['three and half', '3.5'],
  ['two and a half', '2.5'],
  ['two and half', '2.5'],
  ['one and a half', '1.5'],
  ['one and half', '1.5'],
  ['four and a half', '4.5'],
  ['four and half', '4.5'],
  ['three quarter', '0.75'],
  ['three quarters', '0.75'],
  ['three fourth', '0.75'],
  ['three fourths', '0.75'],
  ['five hundred', '500'],
  ['two fifty', '250'],
  ['two hundred and fifty', '250'],
  ['two hundred fifty', '250'],
  ['1 and a half', '1.5'],
  ['1 and half', '1.5'],
  ['2 and a half', '2.5'],
  ['2 and half', '2.5'],
  ['3 and a half', '3.5'],
  ['3 and half', '3.5'],
  ['half', '0.5'],
  ['quarter', '0.25'],
  ['1/2', '0.5'],
  ['1/4', '0.25'],
  ['3/4', '0.75'],
  ['½', '0.5'],
  ['¼', '0.25'],
  ['¾', '0.75'],
];

const UNIT_ALIASES: Array<{ token: string; unit: ProductUnit }> = [
  // Longer phrases first
  { token: 'കിലോഗ്രാം', unit: 'kg' },
  { token: 'കിലോ', unit: 'kg' },
  { token: 'kilograms', unit: 'kg' },
  { token: 'kilogram', unit: 'kg' },
  { token: 'kilos', unit: 'kg' },
  { token: 'kilo', unit: 'kg' },
  { token: 'kgs', unit: 'kg' },
  { token: 'kg', unit: 'kg' },
  { token: 'ഗ്രാം', unit: 'g' },
  { token: 'grams', unit: 'g' },
  { token: 'gram', unit: 'g' },
  { token: 'gms', unit: 'g' },
  { token: 'gm', unit: 'g' },
  { token: 'g', unit: 'g' },
  { token: 'ഡസൻ', unit: 'dozen' },
  { token: 'dozens', unit: 'dozen' },
  { token: 'dozen', unit: 'dozen' },
  { token: 'doz', unit: 'dozen' },
  { token: 'എണ്ണം', unit: 'pcs' },
  { token: 'pieces', unit: 'pcs' },
  { token: 'piece', unit: 'pcs' },
  { token: 'pcs', unit: 'pcs' },
  { token: 'pc', unit: 'pcs' },
  { token: 'nos', unit: 'pcs' },
  { token: 'കെട്ട്', unit: 'bunch' },
  { token: 'bunches', unit: 'bunch' },
  { token: 'bunch', unit: 'bunch' },
  { token: 'പാക്കറ്റ്', unit: 'pack' },
  { token: 'packets', unit: 'pack' },
  { token: 'packet', unit: 'pack' },
  { token: 'packs', unit: 'pack' },
  { token: 'pack', unit: 'pack' },
];

const CLEAR_PATTERNS = [
  'clear bill',
  'clear cart',
  'empty cart',
  'empty bill',
  'remove all',
  'cancel bill',
  'ബിൽ ക്ലിയർ',
  'എല്ലാം ഒഴിവാക്കുക',
];

const REMOVE_KEYWORDS = ['remove', 'delete', 'drop', 'cancel', 'ഒഴിവാക്കുക', 'ഒഴിവാക്കൂ', 'കളയുക', 'വേണ്ട'];
const MODIFY_KEYWORDS = ['change', 'update', 'set', 'make', 'modify', 'ആക്കുക', 'ആക്കൂ', 'മാറ്റുക', 'മാറ്റൂ'];

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[.!?।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function replaceNumberWords(text: string): string {
  let result = ` ${text} `;

  // Replace Malayalam & compound fraction phrases first
  for (const [phrase, numeric] of MALAYALAM_NUMBER_PHRASES) {
    // Handle both Latin and Malayalam word boundaries cleanly
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isAscii = /^[a-z0-9/\s]+$/i.test(phrase);
    const re = isAscii ? new RegExp(`(?<=\\s|^)${escaped}(?=\\s|$)`, 'gi') : new RegExp(escaped, 'g');
    result = result.replace(re, ` ${numeric} `);
  }

  // Handle simple English number words (avoid replacing standalone "a" unless before unit)
  result = result.replace(/\s+/g, ' ').trim();
  const tokens = result.split(' ');
  const out: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const next = tokens[i + 1] ?? '';

    if (tok === 'a' || tok === 'an') {
      // Only treat 'a'/'an' as 1 if followed by a unit keyword
      const nextIsUnit = UNIT_ALIASES.some((u) => u.token === next);
      if (nextIsUnit) {
        out.push('1');
        continue;
      }
    } else if (tok in ENGLISH_NUMBER_WORDS) {
      const val = ENGLISH_NUMBER_WORDS[tok];
      // Support simple "hundred" multiplier like "two hundred"
      if (next === 'hundred' && val > 0 && val < 10) {
        out.push(String(val * 100));
        i += 1;
        continue;
      }
      out.push(String(val));
      continue;
    }

    out.push(tok);
  }

  return out.join(' ').replace(/\s+/g, ' ').trim();
}

function splitSegments(text: string): string[] {
  const normalized = text
    .replace(/\band\s+also\b/gi, '|')
    .replace(/\band\b/gi, '|')
    .replace(/\balso\b/gi, '|')
    .replace(/\bplus\b/gi, '|')
    .replace(/,/g, '|')
    .replace(/&/g, '|')
    .replace(/പിന്നെ/g, '|')
    .replace(/കൂടാതെ/g, '|')
    .replace(/കൂടെ/g, '|');

  // Protect "1 and 0.5" patterns already handled in replaceNumberWords by splitting after phrase replacement
  return normalized
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

interface AliasEntry {
  alias: string;
  product: Product;
}

function buildSortedAliasTable(products: Product[]): AliasEntry[] {
  const entries: AliasEntry[] = [];
  for (const product of products) {
    if (!product.isActive) continue;
    const allNames = new Set<string>([
      product.name.toLowerCase(),
      product.malayalamName.toLowerCase(),
      ...product.aliases.map((a) => a.toLowerCase()),
    ]);
    for (const alias of allNames) {
      if (alias.trim()) {
        entries.push({ alias: alias.trim(), product });
      }
    }
  }
  // Longest aliases match first ("small onion" before "onion")
  entries.sort((a, b) => b.alias.length - a.alias.length);
  return entries;
}

function matchProduct(segment: string, aliasTable: AliasEntry[]): { product: Product; matchedAlias: string; confidence: number } | null {
  const seg = segment.toLowerCase();

  // 1. Exact substring match (longest first)
  for (const entry of aliasTable) {
    const isAscii = /^[a-z0-9\s']+$/i.test(entry.alias);
    if (isAscii) {
      const escaped = entry.alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, 'i');
      if (re.test(seg)) {
        return { product: entry.product, matchedAlias: entry.alias, confidence: 1.0 };
      }
    } else if (seg.includes(entry.alias)) {
      return { product: entry.product, matchedAlias: entry.alias, confidence: 1.0 };
    }
  }

  // 2. Fuzzy match for minor ASCII transcription typos (e.g. "aple" -> "apple")
  const words = seg.split(/\s+/).filter((w) => w.length >= 4 && /^[a-z]+$/.test(w));
  let best: { product: Product; matchedAlias: string; distance: number } | null = null;
  for (const word of words) {
    for (const entry of aliasTable) {
      if (!/^[a-z]+$/.test(entry.alias) || Math.abs(entry.alias.length - word.length) > 1) continue;
      const dist = levenshtein(word, entry.alias);
      if (dist <= 1 && (!best || dist < best.distance)) {
        best = { product: entry.product, matchedAlias: entry.alias, distance: dist };
      }
    }
  }

  if (best) {
    return { product: best.product, matchedAlias: best.matchedAlias, confidence: 0.72 };
  }

  return null;
}

function extractQuantityAndUnit(segment: string, product: Product): { quantity: number; unit: ProductUnit; ambiguous?: string } {
  // Handle attached number + unit like "250g", "1.5kg", "2kg"
  const compact = segment.replace(/(\d+(?:\.\d+)?)\s*(kg|kgs|kilo|kilos|gm|gms|g|gram|grams|pcs|pc|dozen|doz|കിലോ|ഗ്രാം)\b/gi, '$1 $2');

  const numMatch = compact.match(/(\d+(?:\.\d+)?)/);
  let rawQty = numMatch ? parseFloat(numMatch[1]) : NaN;

  // Detect spoken unit token
  let spokenUnit: ProductUnit | null = null;
  const compactTokens = ` ${compact} `;
  for (const entry of UNIT_ALIASES) {
    const isAscii = /^[a-z]+$/i.test(entry.token);
    if (isAscii) {
      const re = new RegExp(`(?:\\s|^)${entry.token}(?:\\s|$)`, 'i');
      if (re.test(compactTokens)) {
        spokenUnit = entry.unit;
        break;
      }
    } else if (compactTokens.includes(entry.token)) {
      spokenUnit = entry.unit;
      break;
    }
  }

  // Handle "250" with no unit for kg products (common in Kerala shops -> 250g)
  if (!Number.isNaN(rawQty) && !spokenUnit && product.unit === 'kg' && rawQty >= 50) {
    const converted = roundQty(rawQty / 1000);
    return {
      quantity: converted,
      unit: 'kg',
      ambiguous: `Interpreted "${rawQty} ${product.name}" as ${rawQty}g (${converted} kg).`,
    };
  }

  if (Number.isNaN(rawQty)) {
    return {
      quantity: 1,
      unit: product.unit,
      ambiguous: `No quantity heard for ${product.name}; defaulted to 1 ${product.unit}.`,
    };
  }

  // Unit conversions into product's base unit
  if (spokenUnit === 'g' && product.unit === 'kg') {
    return { quantity: roundQty(rawQty / 1000), unit: 'kg' };
  }
  if (spokenUnit === 'kg' && product.unit === 'g') {
    return { quantity: roundQty(rawQty * 1000), unit: 'g' };
  }
  if (spokenUnit === 'dozen' && product.unit === 'pcs') {
    return { quantity: roundQty(rawQty * 12), unit: 'pcs' };
  }
  if (spokenUnit === 'pcs' && product.unit === 'dozen') {
    return { quantity: roundQty(rawQty / 12), unit: 'dozen' };
  }

  return {
    quantity: roundQty(Math.max(0.01, rawQty)),
    unit: product.unit,
  };
}

function matchWorkflowIntent(segment: string): ParsedCommandAction | null {
  const s = segment.toLowerCase().trim();
  const has = (patterns: string[]) =>
    patterns.some((p) => {
      const isAscii = /^[a-z0-9\s%]+$/i.test(p);
      if (isAscii) {
        const esc = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(?:^|\\s)${esc}(?:$|\\s)`, 'i').test(s);
      }
      return s.includes(p);
    });

  // Stop / Pause listening
  if (
    has([
      'stop listening',
      'mic off',
      'turn off mic',
      'mute',
      'sleep',
      'stop voice',
      'നിർത്തുക',
      'മൈക്ക് ഓഫ്',
    ])
  ) {
    return { kind: 'stop_listening', rawText: segment, confidence: 1.0 };
  }

  // Language switch
  if (
    has(['switch to malayalam', 'malayalam mode', 'malayalam', 'മലയാളം', 'മലയാളത്തിലേക്ക്'])
  ) {
    return { kind: 'switch_language', language: 'ml-IN', rawText: segment, confidence: 1.0 };
  }
  if (
    has(['switch to english', 'english mode', 'english', 'ഇംഗ്ലീഷ്', 'ഇംഗ്ലീഷിലേക്ക്'])
  ) {
    return { kind: 'switch_language', language: 'en-IN', rawText: segment, confidence: 1.0 };
  }

  // Clear discount / Apply discount
  if (has(['remove discount', 'clear discount', 'no discount', 'ഡിസ്കൗണ്ട് ഒഴിവാക്കുക'])) {
    return { kind: 'clear_discount', rawText: segment, confidence: 1.0 };
  }
  if (has(['discount', 'ഡിസ്കൗണ്ട്', 'കിഴിവ്'])) {
    const numMatch = s.match(/(\d+(?:\.\d+)?)/);
    if (numMatch) {
      const value = parseFloat(numMatch[1]);
      const isPercent = s.includes('%') || s.includes('percent') || s.includes('ശതമാനം');
      if (value > 0) {
        return {
          kind: 'discount',
          discountType: isPercent ? 'percent' : 'flat',
          value,
          rawText: segment,
          confidence: 1.0,
        };
      }
    }
  }

  // New / Next bill
  if (
    has([
      'new bill',
      'next bill',
      'start new bill',
      'next customer',
      'fresh bill',
      'പുതിയ ബിൽ',
      'അടുത്ത ബിൽ',
    ])
  ) {
    return { kind: 'new_bill', rawText: segment, confidence: 1.0 };
  }

  // Receipt width
  if (s.includes('58mm') || s.includes('58 mm') || has(['small receipt', 'compact receipt'])) {
    return { kind: 'set_receipt_size', size: '58mm', rawText: segment, confidence: 1.0 };
  }
  if (s.includes('80mm') || s.includes('80 mm') || has(['large receipt', 'standard receipt'])) {
    return { kind: 'set_receipt_size', size: '80mm', rawText: segment, confidence: 1.0 };
  }

  // Save & Print / Checkout
  if (has(['save print', 'save_and_print', 'checkout and print', 'bill and print'])) {
    return { kind: 'checkout', autoPrint: true, rawText: segment, confidence: 1.0 };
  }
  if (
    has([
      'print receipt',
      'print bill',
      'print now',
      'reprint',
      'print',
      'പ്രിന്റ് ചെയ്യുക',
      'പ്രിന്റ്',
    ])
  ) {
    return { kind: 'print_receipt', rawText: segment, confidence: 1.0 };
  }

  // Hold bill
  if (has(['hold bill', 'park bill', 'save for later', 'hold this bill', 'ഹോൾഡ്', 'ബിൽ ഹോൾഡ്'])) {
    return { kind: 'hold_bill', rawText: segment, confidence: 1.0 };
  }

  // Checkout
  if (
    has([
      'checkout',
      'check out',
      'proceed to checkout',
      'proceed to pay',
      'go to payment',
      'finish bill',
      'complete bill',
      'close bill',
      'make bill',
      'pay bill',
      'ചെക്ക് ഔട്ട്',
      'ബിൽ അടയ്ക്കുക',
      'പേയ്മെന്റ്',
    ])
  ) {
    return { kind: 'checkout', autoPrint: false, rawText: segment, confidence: 1.0 };
  }

  // Payment method selection
  if (has(['pay by upi', 'upi payment', 'upi', 'gpay', 'google pay', 'phonepe', 'paytm', 'qr', 'യുപിഐ'])) {
    return { kind: 'set_payment_method', method: 'upi', rawText: segment, confidence: 1.0 };
  }
  if (has(['pay by card', 'card payment', 'credit card', 'debit card', 'card', 'കാർഡ്'])) {
    return { kind: 'set_payment_method', method: 'card', rawText: segment, confidence: 1.0 };
  }
  if (has(['split payment', 'split bill', 'split', 'സ്പ്ലിറ്റ്'])) {
    return { kind: 'set_payment_method', method: 'split', rawText: segment, confidence: 1.0 };
  }
  if (has(['pay by cash', 'cash payment', 'cash', 'ക്യാഷ്', 'പണം'])) {
    return { kind: 'set_payment_method', method: 'cash', rawText: segment, confidence: 1.0 };
  }

  // Cash received amount
  if (has(['received', 'tendered', 'gave', 'paid', 'amount received', 'തന്നു', 'ലഭിച്ചു'])) {
    const numMatch = s.match(/(\d+(?:\.\d+)?)/);
    if (numMatch) {
      const amountRupees = parseFloat(numMatch[1]);
      if (amountRupees > 0) {
        return { kind: 'set_amount_received', amountRupees, rawText: segment, confidence: 1.0 };
      }
    }
  }

  // Customer name
  const custMatch = s.match(/(?:customer name|customer is|customer)\s+([a-z\u0D00-\u0D7F\s]{2,30})/i);
  if (custMatch && custMatch[1]?.trim()) {
    const cleanName = custMatch[1].trim();
    if (!['gave', 'paid'].includes(cleanName)) {
      return {
        kind: 'set_customer_name',
        name: cleanName.replace(/\b\w/g, (c) => c.toUpperCase()),
        rawText: segment,
        confidence: 0.95,
      };
    }
  }

  // Confirm / Yes / Complete payment
  if (
    has([
      'confirm payment',
      'complete payment',
      'finish payment',
      'confirm order',
      'confirm',
      'yes',
      'proceed',
      'ok',
      'okay',
      'done',
      'pay now',
      'ശരി',
      'അതെ',
      'സ്ഥിരീകരിക്കുക',
    ])
  ) {
    return { kind: 'confirm', rawText: segment, confidence: 1.0 };
  }

  // Cancel / No / Back
  if (has(['cancel', 'go back', 'back', 'close', 'no', 'never mind', 'റദ്ദാക്കുക', 'വേണ്ട'])) {
    return { kind: 'cancel', rawText: segment, confidence: 1.0 };
  }

  return null;
}

export function parseVoiceCommand(rawTranscript: string, products: Product[]): ParseResult {
  const cleaned = normalizeText(rawTranscript);
  if (!cleaned) {
    return {
      rawTranscript,
      actions: [],
      unrecognisedSegments: [],
      ambiguousNotes: ['Please speak or type a command first.'],
      requiresConfirmation: false,
      summary: 'No command provided.',
    };
  }

  // Check bill-level clear command
  if (CLEAR_PATTERNS.some((p) => cleaned.includes(p))) {
    return {
      rawTranscript,
      actions: [{ kind: 'clear_bill', rawText: rawTranscript, confidence: 1.0 }],
      unrecognisedSegments: [],
      ambiguousNotes: [],
      requiresConfirmation: true,
      summary: 'Clear current bill (confirmation required)',
    };
  }

  // Protect compound phrases containing "and" before segment splitting
  const protectedText = cleaned
    .replace(/\bsave\s+and\s+print\b/gi, 'save_and_print')
    .replace(/\bone\s+and\s+a\s+half\b/gi, '1.5')
    .replace(/\bone\s+and\s+half\b/gi, '1.5')
    .replace(/\btwo\s+and\s+a\s+half\b/gi, '2.5')
    .replace(/\btwo\s+and\s+half\b/gi, '2.5')
    .replace(/\bthree\s+and\s+a\s+half\b/gi, '3.5')
    .replace(/\bthree\s+and\s+half\b/gi, '3.5');

  const withNumbers = replaceNumberWords(protectedText);
  const segments = splitSegments(withNumbers);
  const aliasTable = buildSortedAliasTable(products);

  const actions: ParsedCommandAction[] = [];
  const unrecognisedSegments: string[] = [];
  const ambiguousNotes: string[] = [];
  let requiresConfirmation = false;

  for (const segment of segments) {
    // 1. Check remove/modify product commands BEFORE generic cancel/workflow keywords
    // so "Remove apple" or "ആപ്പിൾ വേണ്ട" matches Remove Apple instead of generic Cancel
    const isRemove = REMOVE_KEYWORDS.some((kw) => {
      const isAscii = /^[a-z]+$/.test(kw);
      return isAscii ? new RegExp(`\\b${kw}\\b`, 'i').test(segment) : segment.includes(kw);
    });

    const isModify =
      !isRemove &&
      MODIFY_KEYWORDS.some((kw) => {
        const isAscii = /^[a-z]+$/.test(kw);
        return isAscii ? new RegExp(`\\b${kw}\\b`, 'i').test(segment) : segment.includes(kw);
      });

    const productMatch = matchProduct(segment, aliasTable);
    if (productMatch) {
      if (productMatch.confidence < 0.9) {
        ambiguousNotes.push(
          `Matched "${segment}" to ${productMatch.product.name} (${productMatch.product.malayalamName}) — please verify.`
        );
      }

      if (isRemove) {
        requiresConfirmation = true;
        actions.push({
          kind: 'remove',
          product: productMatch.product,
          rawText: segment,
          confidence: productMatch.confidence,
        });
        continue;
      }

      const { quantity, unit, ambiguous } = extractQuantityAndUnit(segment, productMatch.product);
      if (ambiguous) ambiguousNotes.push(ambiguous);

      if (isModify) {
        actions.push({
          kind: 'set_qty',
          product: productMatch.product,
          quantity,
          unit,
          rawText: segment,
          confidence: productMatch.confidence,
        });
      } else {
        actions.push({
          kind: 'add',
          product: productMatch.product,
          quantity,
          unit,
          rawText: segment,
          confidence: productMatch.confidence,
        });
      }
      continue;
    }

    // 2. Check full POS workflow commands (checkout, payment, print, confirm, cancel, hold, discount, language, stop)
    const workflow = matchWorkflowIntent(segment);
    if (workflow) {
      actions.push(workflow);
      continue;
    }

    unrecognisedSegments.push(segment);
  }

  let summary = '';
  if (actions.length === 0) {
    summary = 'Could not recognise any products or commands.';
  } else {
    const parts = actions.map((a) => {
      switch (a.kind) {
        case 'clear_bill': return 'Clear bill';
        case 'remove': return `Remove ${a.product.name}`;
        case 'set_qty': return `Set ${a.product.name} to ${a.quantity} ${a.unit}`;
        case 'add': return `Add ${a.quantity} ${a.unit} ${a.product.name}`;
        case 'discount': return `Discount ${a.discountType === 'percent' ? `${a.value}%` : `₹${a.value}`}`;
        case 'clear_discount': return 'Clear discount';
        case 'hold_bill': return 'Hold bill';
        case 'checkout': return a.autoPrint ? 'Save & Print' : 'Open checkout';
        case 'set_payment_method': return `Payment: ${a.method.toUpperCase()}`;
        case 'set_amount_received': return `Received ₹${a.amountRupees}`;
        case 'set_customer_name': return `Customer: ${a.name}`;
        case 'confirm': return 'Confirm';
        case 'cancel': return 'Cancel';
        case 'print_receipt': return 'Print receipt';
        case 'set_receipt_size': return `Receipt size ${a.size}`;
        case 'new_bill': return 'Start new bill';
        case 'switch_language': return `Language: ${a.language === 'ml-IN' ? 'Malayalam' : 'English'}`;
        case 'stop_listening': return 'Stop listening';
      }
    });
    summary = parts.join(', ');
  }

  return {
    rawTranscript,
    actions,
    unrecognisedSegments,
    ambiguousNotes,
    requiresConfirmation,
    summary,
  };
}
