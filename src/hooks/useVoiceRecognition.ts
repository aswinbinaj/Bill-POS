import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ParseResult,
  ParsedCommandAction,
  PaymentMethod,
  ReceiptSize,
  VoiceLanguage,
  VoiceStatus,
} from '../types';
import { isSpeechRecognitionSupported, speechService } from '../services/voice/speechRecognition';
import { ruleBasedVoiceParser } from '../services/voice/voiceEngine';
import { useAppStore } from '../store/useAppStore';
import { usePosStore } from '../store/usePosStore';
import { useToastStore } from '../store/useToastStore';

export interface PendingVoiceConfirmation {
  actions: ParsedCommandAction[];
  transcript: string;
  description: string;
}

export interface VoiceWorkflowHandlers {
  isCheckoutOpen: () => boolean;
  isReceiptViewOpen: () => boolean;
  isPrintConfirmOpen: () => boolean;
  isClearConfirmOpen: () => boolean;
  onHoldBill: () => void;
  onRequestClearBill: () => void;
  onConfirmClearBill: () => void;
  onCancelClearBill: () => void;
  onOpenCheckout: (autoPrint: boolean) => void;
  onSetPaymentMethod: (method: PaymentMethod) => void;
  onSetAmountReceived: (amountRupees: number) => void;
  onSetCustomerName: (name: string) => void;
  onConfirmPayment: () => void;
  onCancelCheckout: () => void;
  onPrintReceipt: () => void;
  onConfirmPrint: () => void;
  onCancelPrint: () => void;
  onSetReceiptSize: (size: ReceiptSize) => void;
  onNewBill: () => void;
  onSwitchLanguage: (lang: VoiceLanguage) => void;
}

export function useVoiceRecognition(
  language: VoiceLanguage,
  workflowHandlers?: VoiceWorkflowHandlers
) {
  const products = useAppStore((s) => s.products);
  const addToCart = usePosStore((s) => s.addToCart);
  const setCartItemQuantity = usePosStore((s) => s.setCartItemQuantity);
  const removeFromCart = usePosStore((s) => s.removeFromCart);
  const clearCart = usePosStore((s) => s.clearCart);
  const setDiscount = usePosStore((s) => s.setDiscount);
  const showToast = useToastStore((s) => s.showToast);

  const supported = isSpeechRecognitionSupported();
  const [status, setStatus] = useState<VoiceStatus>(supported ? 'ready' : 'unsupported');
  const [handsFree, setHandsFree] = useState(true);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [transcriptInput, setTranscriptInput] = useState('');
  const [lastResult, setLastResult] = useState<ParseResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    supported
      ? 'Tap Hands-Free (F2) once — auto-loop keeps listening through checkout & print'
      : 'Speech recognition is unavailable in this browser. Type a command below.'
  );
  const [pendingConfirmation, setPendingConfirmation] = useState<PendingVoiceConfirmation | null>(null);

  const lastFinalRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });
  const productsRef = useRef(products);
  productsRef.current = products;

  const workflowRef = useRef(workflowHandlers);
  workflowRef.current = workflowHandlers;

  const pendingRef = useRef(pendingConfirmation);
  pendingRef.current = pendingConfirmation;

  const stopListening = useCallback(() => {
    speechService.stop();
    setIsSessionActive(false);
    setInterimTranscript('');
    setStatus((prev) => (prev === 'listening' ? 'ready' : prev));
    setStatusMessage('Stopped listening. Tap Hands-Free (F2) to resume.');
  }, []);

  const applyActions = useCallback(
    (actions: ParsedCommandAction[]) => {
      const wf = workflowRef.current;
      const messages: string[] = [];

      for (const action of actions) {
        switch (action.kind) {
          case 'add':
            addToCart(action.product, action.quantity, 'voice');
            messages.push(`+${action.quantity} ${action.unit} ${action.product.name}`);
            break;
          case 'set_qty':
            setCartItemQuantity(action.product.id, action.quantity);
            messages.push(`${action.product.name} → ${action.quantity} ${action.unit}`);
            break;
          case 'remove':
            removeFromCart(action.product.id);
            messages.push(`Removed ${action.product.name}`);
            break;
          case 'clear_bill':
            clearCart();
            messages.push('Bill cleared');
            break;
          case 'discount':
            setDiscount(action.discountType, action.value);
            messages.push(
              `Discount ${action.discountType === 'percent' ? `${action.value}%` : `₹${action.value}`}`
            );
            break;
          case 'clear_discount':
            setDiscount('flat', 0);
            messages.push('Discount removed');
            break;
          case 'hold_bill':
            wf?.onHoldBill();
            messages.push('Bill held');
            break;
          case 'checkout':
            wf?.onOpenCheckout(Boolean(action.autoPrint));
            messages.push(action.autoPrint ? 'Checkout & Print opened' : 'Checkout opened');
            break;
          case 'set_payment_method':
            wf?.onSetPaymentMethod(action.method);
            messages.push(`Payment: ${action.method.toUpperCase()}`);
            break;
          case 'set_amount_received':
            wf?.onSetAmountReceived(action.amountRupees);
            messages.push(`Received ₹${action.amountRupees}`);
            break;
          case 'set_customer_name':
            wf?.onSetCustomerName(action.name);
            messages.push(`Customer: ${action.name}`);
            break;
          case 'print_receipt':
            if (wf?.isReceiptViewOpen()) {
              wf.onPrintReceipt();
              messages.push('Printing receipt');
            } else {
              wf?.onOpenCheckout(true);
              messages.push('Opening checkout to print');
            }
            break;
          case 'set_receipt_size':
            wf?.onSetReceiptSize(action.size);
            messages.push(`Receipt size: ${action.size}`);
            break;
          case 'new_bill':
            wf?.onNewBill();
            messages.push('Ready for new bill');
            break;
          case 'switch_language':
            wf?.onSwitchLanguage(action.language);
            speechService.setLanguage(action.language);
            messages.push(
              action.language === 'ml-IN' ? 'Switched to Malayalam' : 'Switched to English'
            );
            break;
          case 'stop_listening':
            stopListening();
            messages.push('Voice paused');
            break;
          case 'confirm':
            if (pendingRef.current) {
              const pend = pendingRef.current;
              setPendingConfirmation(null);
              applyActions(pend.actions);
              return;
            }
            if (wf?.isClearConfirmOpen()) {
              wf.onConfirmClearBill();
              messages.push('Bill cleared');
            } else if (wf?.isPrintConfirmOpen()) {
              wf.onConfirmPrint();
              messages.push('Opening print dialog');
            } else if (wf?.isCheckoutOpen() && !wf.isReceiptViewOpen()) {
              wf.onConfirmPayment();
              messages.push('Payment confirmed');
            } else {
              messages.push('Nothing waiting for confirmation');
            }
            break;
          case 'cancel':
            if (pendingRef.current) {
              setPendingConfirmation(null);
              messages.push('Action cancelled');
            } else if (wf?.isClearConfirmOpen()) {
              wf.onCancelClearBill();
              messages.push('Clear bill cancelled');
            } else if (wf?.isPrintConfirmOpen()) {
              wf.onCancelPrint();
              messages.push('Print cancelled');
            } else if (wf?.isCheckoutOpen()) {
              wf.onCancelCheckout();
              messages.push('Closed checkout');
            } else {
              messages.push('Nothing to cancel');
            }
            break;
        }
      }

      const summary = messages.join(' • ') || 'Command applied';
      setStatus(speechService.active ? 'listening' : 'added');
      setStatusMessage(summary);
      showToast({ title: summary, type: 'success' });
    },
    [addToCart, setCartItemQuantity, removeFromCart, clearCart, setDiscount, showToast, stopListening]
  );

  const processTranscript = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      setStatus('processing');
      setStatusMessage(`Processing “${trimmed}”...`);
      setTranscriptInput(trimmed);

      const parsed = await ruleBasedVoiceParser.parse(trimmed, productsRef.current);
      setLastResult(parsed);

      if (parsed.actions.length === 0) {
        setStatus(speechService.active ? 'listening' : 'unrecognised');
        setStatusMessage(
          parsed.ambiguousNotes[0] ||
            `Didn't understand “${trimmed}”. Try “1 kg apple”, “Checkout”, “UPI”, or “Confirm”.`
        );
        return;
      }

      const destructiveActions = parsed.actions.filter(
        (a) => a.kind === 'remove' || a.kind === 'clear_bill'
      );
      const immediateActions = parsed.actions.filter(
        (a) => a.kind !== 'remove' && a.kind !== 'clear_bill'
      );

      if (immediateActions.length > 0) {
        applyActions(immediateActions);
      }

      if (destructiveActions.length > 0) {
        const desc = destructiveActions
          .map((a) =>
            a.kind === 'clear_bill'
              ? 'clear the entire bill'
              : `remove ${a.product.name} from the bill`
          )
          .join(' and ');
        setPendingConfirmation({
          actions: destructiveActions,
          transcript: trimmed,
          description: `Say “Confirm” or “Cancel” to ${desc}.`,
        });
        setStatusMessage(`Confirmation needed — say “Confirm” or “Cancel”.`);
        return;
      }

      if (parsed.unrecognisedSegments.length > 0) {
        showToast({
          title: 'Some words were skipped',
          description: parsed.unrecognisedSegments.join(', '),
          type: 'warning',
        });
      }
    },
    [applyActions, showToast]
  );

  const confirmPendingAction = useCallback(() => {
    if (!pendingConfirmation) return;
    const acts = pendingConfirmation.actions;
    setPendingConfirmation(null);
    applyActions(acts);
  }, [pendingConfirmation, applyActions]);

  const cancelPendingAction = useCallback(() => {
    setPendingConfirmation(null);
    setStatus(speechService.active ? 'listening' : supported ? 'ready' : 'unsupported');
    setStatusMessage('Action cancelled. Listening for next command.');
  }, [supported]);

  const startListening = useCallback(() => {
    if (!supported) {
      setStatus('unsupported');
      setStatusMessage(
        'Browser does not support Web Speech API. Use Chrome/Edge or type the command below.'
      );
      return;
    }

    setInterimTranscript('');
    setLastResult(null);

    const started = speechService.start(
      language,
      {
        onStart: () => {
          setIsSessionActive(true);
          setStatus('listening');
          setStatusMessage(
            handsFree
              ? language === 'ml-IN'
                ? 'Hands-free (Malayalam) active — speak items, “ചെക്ക് ഔട്ട്”, “ക്യാഷ്”, “ശരി”'
                : 'Hands-free listening — speak items, “Checkout”, “Cash”, “Confirm”, “Print”'
              : language === 'ml-IN'
              ? 'Listening (Malayalam)... Speak now'
              : 'Listening (English)... Speak now'
          );
        },
        onInterim: (text) => {
          setInterimTranscript(text);
        },
        onFinal: (text) => {
          setInterimTranscript('');
          const now = Date.now();
          if (
            lastFinalRef.current.text === text.toLowerCase() &&
            now - lastFinalRef.current.time < 1800
          ) {
            return;
          }
          lastFinalRef.current = { text: text.toLowerCase(), time: now };
          void processTranscript(text);
        },
        onError: (code, message) => {
          setInterimTranscript('');
          if (code === 'permission_denied') {
            setIsSessionActive(false);
            setStatus('permission_denied');
            setStatusMessage(message);
          } else if (code === 'unsupported') {
            setIsSessionActive(false);
            setStatus('unsupported');
            setStatusMessage(message);
          } else if (code === 'no_speech') {
            setStatus('ready');
            setStatusMessage(message);
          } else if (code === 'network') {
            setIsSessionActive(false);
            setStatus('service_unavailable');
            setStatusMessage(message);
          } else {
            setIsSessionActive(false);
            setStatus('unrecognised');
            setStatusMessage(message);
          }
        },
        onEnd: () => {
          setIsSessionActive(false);
          setInterimTranscript('');
          setStatus((prev) => (prev === 'listening' ? 'ready' : prev));
        },
      },
      { continuous: handsFree }
    );

    if (started) setIsSessionActive(true);
  }, [language, handsFree, processTranscript, supported]);

  const toggleListening = useCallback(() => {
    if (isSessionActive || status === 'listening') {
      stopListening();
    } else {
      startListening();
    }
  }, [isSessionActive, status, startListening, stopListening]);

  // Keep speech recognition language synchronized if user clicks language buttons while listening
  useEffect(() => {
    if (speechService.active) {
      speechService.setLanguage(language);
    }
  }, [language]);

  useEffect(() => {
    return () => {
      speechService.stop();
    };
  }, []);

  return {
    supported,
    status,
    handsFree,
    setHandsFree,
    isListening: isSessionActive || status === 'listening',
    interimTranscript,
    transcriptInput,
    setTranscriptInput,
    lastResult,
    statusMessage,
    pendingConfirmation,
    startListening,
    stopListening,
    toggleListening,
    processTranscript,
    confirmPendingAction,
    cancelPendingAction,
  };
}
