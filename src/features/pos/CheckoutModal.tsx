import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { Banknote, Smartphone, CreditCard, Split, Printer, CheckCircle2, Mic } from 'lucide-react';
import type { CartItem, Invoice, PaymentMethod, ReceiptSize, ShopSettings } from '../../types';
import { Button, ConfirmDialog, Input, Label, Modal } from '../../components/ui';
import { ReceiptPaper } from '../../components/ReceiptPreview';
import { calculateBillTotals, formatINR, rupeesToPaise } from '../../utils/money';
import { cn } from '../../utils/cn';

export interface CheckoutVoiceHandle {
  isReceiptViewOpen: () => boolean;
  isPrintConfirmOpen: () => boolean;
  setPaymentMethod: (method: PaymentMethod) => void;
  setAmountReceived: (amountRupees: number) => void;
  setCustomerName: (name: string) => void;
  confirmPayment: () => void;
  triggerPrint: () => void;
  confirmPrint: () => void;
  cancelPrint: () => void;
  setReceiptSize: (size: ReceiptSize) => void;
  finishAndClose: () => void;
}

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  discountType: 'flat' | 'percent';
  discountValue: number;
  settings: ShopSettings;
  defaultCustomerName?: string;
  defaultCustomerPhone?: string;
  openPrintAfterSave?: boolean;
  isVoiceListening?: boolean;
  interimTranscript?: string;
  voiceStatusMessage?: string;
  onSubmitVoiceCommand?: (text: string) => void;
  onCompleteSale: (payload: {
    paymentMethod: PaymentMethod;
    amountReceivedPaise: number;
    splitPayment?: { cashPaise: number; upiPaise: number; cardPaise: number };
    customerName?: string;
    customerPhone?: string;
  }) => Invoice;
  onFinished: () => void;
}

export const CheckoutModal = forwardRef<CheckoutVoiceHandle, CheckoutModalProps>(
  function CheckoutModal(
    {
      open,
      onClose,
      items,
      discountType,
      discountValue,
      settings,
      defaultCustomerName = '',
      defaultCustomerPhone = '',
      openPrintAfterSave = false,
      isVoiceListening = false,
      interimTranscript = '',
      voiceStatusMessage = '',
      onSubmitVoiceCommand,
      onCompleteSale,
      onFinished,
    },
    ref
  ) {
    const sym = settings.currencySymbol || '₹';
    const totals = calculateBillTotals({
      items,
      discountType,
      discountValue,
      taxEnabled: settings.taxEnabled,
      taxRatePercent: settings.taxRatePercent,
      roundOffEnabled: settings.roundOffEnabled,
    });

    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
    const [receivedInput, setReceivedInput] = useState('');
    const [splitCash, setSplitCash] = useState('');
    const [splitUpi, setSplitUpi] = useState('');
    const [splitCard, setSplitCard] = useState('');
    const [customerName, setCustomerName] = useState(defaultCustomerName);
    const [customerPhone, setCustomerPhone] = useState(defaultCustomerPhone);
    const [error, setError] = useState('');
    const [completedInvoice, setCompletedInvoice] = useState<Invoice | null>(null);
    const [receiptSize, setReceiptSize] = useState<ReceiptSize>(settings.receiptSize);
    const [confirmPrintOpen, setConfirmPrintOpen] = useState(false);

    useEffect(() => {
      if (open) {
        setPaymentMethod('cash');
        setReceivedInput(String(totals.grandTotalPaise / 100));
        setSplitCash(String(Math.floor(totals.grandTotalPaise / 200)));
        setSplitUpi(
          String((totals.grandTotalPaise - Math.floor(totals.grandTotalPaise / 200) * 100) / 100)
        );
        setSplitCard('0');
        setCustomerName(defaultCustomerName);
        setCustomerPhone(defaultCustomerPhone);
        setError('');
        setCompletedInvoice(null);
        setConfirmPrintOpen(false);
        setReceiptSize(settings.receiptSize);
      }
    }, [open, totals.grandTotalPaise, defaultCustomerName, defaultCustomerPhone, settings.receiptSize]);

    const receivedPaise =
      paymentMethod === 'cash'
        ? rupeesToPaise(receivedInput || 0)
        : paymentMethod === 'split'
        ? rupeesToPaise(splitCash || 0) +
          rupeesToPaise(splitUpi || 0) +
          rupeesToPaise(splitCard || 0)
        : totals.grandTotalPaise;

    const balancePaise = receivedPaise - totals.grandTotalPaise;

    const handleConfirmPayment = () => {
      setError('');
      if (items.length === 0 || completedInvoice) return;

      if (paymentMethod === 'cash' && receivedPaise < totals.grandTotalPaise) {
        setError('Amount received is less than the grand total.');
        return;
      }

      if (paymentMethod === 'split') {
        const cashPaise = rupeesToPaise(splitCash || 0);
        const upiPaise = rupeesToPaise(splitUpi || 0);
        const cardPaise = rupeesToPaise(splitCard || 0);
        if (cashPaise + upiPaise + cardPaise < totals.grandTotalPaise) {
          setError('Split payment total must equal or exceed the grand total.');
          return;
        }
        const inv = onCompleteSale({
          paymentMethod,
          amountReceivedPaise: cashPaise + upiPaise + cardPaise,
          splitPayment: { cashPaise, upiPaise, cardPaise },
          customerName,
          customerPhone,
        });
        setCompletedInvoice(inv);
        if (openPrintAfterSave && !settings.confirmBeforePrint) {
          window.setTimeout(() => window.print(), 200);
        }
        return;
      }

      const inv = onCompleteSale({
        paymentMethod,
        amountReceivedPaise: receivedPaise,
        customerName,
        customerPhone,
      });
      setCompletedInvoice(inv);
      if (openPrintAfterSave && !settings.confirmBeforePrint) {
        window.setTimeout(() => window.print(), 200);
      }
    };

    const triggerPrint = () => {
      if (!completedInvoice) return;
      if (settings.confirmBeforePrint) {
        setConfirmPrintOpen(true);
      } else {
        window.print();
      }
    };

    const finishAndClose = () => {
      onFinished();
      onClose();
    };

    useImperativeHandle(ref, () => ({
      isReceiptViewOpen: () => Boolean(completedInvoice),
      isPrintConfirmOpen: () => confirmPrintOpen,
      setPaymentMethod: (method) => {
        setPaymentMethod(method);
        setError('');
      },
      setAmountReceived: (amountRupees) => {
        setPaymentMethod('cash');
        setReceivedInput(String(amountRupees));
        setError('');
      },
      setCustomerName: (name) => setCustomerName(name),
      confirmPayment: () => handleConfirmPayment(),
      triggerPrint: () => triggerPrint(),
      confirmPrint: () => {
        setConfirmPrintOpen(false);
        window.setTimeout(() => window.print(), 100);
      },
      cancelPrint: () => setConfirmPrintOpen(false),
      setReceiptSize: (size) => setReceiptSize(size),
      finishAndClose: () => finishAndClose(),
    }));

    const paymentOptions: Array<{ id: PaymentMethod; label: string; icon: React.ReactNode }> = [
      { id: 'cash', label: 'Cash', icon: <Banknote className="w-5 h-5" /> },
      { id: 'upi', label: 'UPI', icon: <Smartphone className="w-5 h-5" /> },
      { id: 'card', label: 'Card', icon: <CreditCard className="w-5 h-5" /> },
      { id: 'split', label: 'Split', icon: <Split className="w-5 h-5" /> },
    ];

    const exactRupees = totals.grandTotalPaise / 100;
    const quickCashValues = Array.from(
      new Set(
        [
          exactRupees,
          Math.ceil(exactRupees / 50) * 50,
          Math.ceil(exactRupees / 100) * 100,
          500,
          1000,
        ].filter((v) => v >= exactRupees)
      )
    ).slice(0, 4);

    const voiceChips = completedInvoice
      ? ['Print receipt', '58mm', '80mm', 'New bill']
      : paymentMethod === 'cash'
      ? ['UPI', 'Card', `Received ${Math.ceil(exactRupees / 100) * 100}`, 'Confirm payment', 'Cancel']
      : ['Cash', 'UPI', 'Card', 'Confirm payment', 'Cancel'];

    return (
      <>
        <Modal
          open={open}
          onClose={() => {
            if (completedInvoice) onFinished();
            onClose();
          }}
          title={completedInvoice ? 'Sale Completed' : 'Checkout & Payment'}
          description={
            completedInvoice
              ? `Invoice ${completedInvoice.invoiceNumber} saved (demo mode)`
              : `${items.length} item${items.length === 1 ? '' : 's'} — review payment and confirm`
          }
          maxWidth={completedInvoice ? 'max-w-2xl' : 'max-w-lg'}
        >
          {/* Voice Command Guidance Strip inside Checkout */}
          {onSubmitVoiceCommand && (
            <div className="mb-4 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2.5 space-y-2">
              <div className="flex items-center gap-2 text-[13px] text-[#166534]">
                <Mic className={cn('w-4 h-4 shrink-0', isVoiceListening && 'animate-pulse text-[#15803D]')} />
                <span className="font-semibold">
                  {isVoiceListening ? 'Voice listening:' : 'Voice commands:'}
                </span>
                <span className="truncate">
                  {interimTranscript
                    ? `“${interimTranscript}”`
                    : voiceStatusMessage || (completedInvoice ? 'Say “Print receipt” or “New bill”' : 'Say “Cash”, “UPI”, “Received 500”, or “Confirm payment”')}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {voiceChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => onSubmitVoiceCommand(chip)}
                    className="text-[12px] font-medium px-2.5 py-1 rounded-md border border-[#86EFAC] bg-white text-[#166534] hover:bg-[#DCFCE7] transition-colors min-h-[28px]"
                  >
                    “{chip}”
                  </button>
                ))}
              </div>
            </div>
          )}

          {!completedInvoice ? (
            <div className="space-y-5">
              {/* Total Banner */}
              <div className="rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-3 flex items-center justify-between">
                <span className="text-[16px] font-medium text-[#166534]">Amount Payable</span>
                <span className="text-[36px] font-bold text-[#15803D] tabular-nums leading-none">
                  {formatINR(totals.grandTotalPaise, { symbol: sym })}
                </span>
              </div>

              {/* Payment Method */}
              <div>
                <Label>Payment Method</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {paymentOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(opt.id);
                        setError('');
                      }}
                      className={cn(
                        'min-h-[54px] rounded-lg border flex flex-col items-center justify-center gap-1 text-[14px] font-medium transition-colors',
                        paymentMethod === opt.id
                          ? 'bg-[#15803D] text-white border-[#15803D]'
                          : 'bg-white text-[#111827] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                      )}
                    >
                      {opt.icon}
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cash Input */}
              {paymentMethod === 'cash' && (
                <div className="space-y-2.5">
                  <div>
                    <Label htmlFor="cash-received">Amount Received ({sym})</Label>
                    <Input
                      id="cash-received"
                      type="number"
                      min="0"
                      step="any"
                      value={receivedInput}
                      onChange={(e) => setReceivedInput(e.target.value)}
                      className="text-[20px] font-semibold tabular-nums"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {quickCashValues.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setReceivedInput(String(val))}
                        className="min-h-[40px] px-3 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#DCFCE7] hover:border-[#86EFAC] text-[14px] font-medium tabular-nums"
                      >
                        {sym}{val}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-1 text-[16px]">
                    <span className="text-[#475569]">Balance to Return</span>
                    <span
                      className={cn(
                        'font-bold tabular-nums text-[20px]',
                        balancePaise >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                      )}
                    >
                      {balancePaise >= 0
                        ? formatINR(balancePaise, { symbol: sym })
                        : `Short ${formatINR(Math.abs(balancePaise), { symbol: sym })}`}
                    </span>
                  </div>
                </div>
              )}

              {/* UPI / Card Info */}
              {(paymentMethod === 'upi' || paymentMethod === 'card') && (
                <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-[15px] text-[#334155]">
                  Simulated {paymentMethod.toUpperCase()} payment of{' '}
                  <strong className="tabular-nums text-[#111827]">
                    {formatINR(totals.grandTotalPaise, { symbol: sym })}
                  </strong>
                  . Say <strong>“Confirm payment”</strong> once received.
                </div>
              )}

              {/* Split Payment */}
              {paymentMethod === 'split' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <Label htmlFor="split-cash">Cash ({sym})</Label>
                      <Input
                        id="split-cash"
                        type="number"
                        min="0"
                        value={splitCash}
                        onChange={(e) => setSplitCash(e.target.value)}
                        className="tabular-nums"
                      />
                    </div>
                    <div>
                      <Label htmlFor="split-upi">UPI ({sym})</Label>
                      <Input
                        id="split-upi"
                        type="number"
                        min="0"
                        value={splitUpi}
                        onChange={(e) => setSplitUpi(e.target.value)}
                        className="tabular-nums"
                      />
                    </div>
                    <div>
                      <Label htmlFor="split-card">Card ({sym})</Label>
                      <Input
                        id="split-card"
                        type="number"
                        min="0"
                        value={splitCard}
                        onChange={(e) => setSplitCard(e.target.value)}
                        className="tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="flex justify-between text-[15px]">
                    <span className="text-[#475569]">Combined Total</span>
                    <span
                      className={cn(
                        'font-semibold tabular-nums',
                        balancePaise >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                      )}
                    >
                      {formatINR(receivedPaise, { symbol: sym })}
                    </span>
                  </div>
                </div>
              )}

              {/* Optional Customer Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-[#E2E8F0]">
                <div>
                  <Label htmlFor="cust-name">Customer Name (Optional)</Label>
                  <Input
                    id="cust-name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Walk-in customer"
                  />
                </div>
                <div>
                  <Label htmlFor="cust-phone">Mobile Number (Optional)</Label>
                  <Input
                    id="cust-phone"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="98470 XXXXX"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-md bg-[#FEE2E2] border border-[#FCA5A5] px-3 py-2 text-[14px] text-[#B91C1C]">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Button variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button variant="primary" size="lg" onClick={handleConfirmPayment}>
                  Confirm Payment
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-lg bg-[#DCFCE7] border border-[#86EFAC] px-4 py-3 text-[#166534]">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <div>
                  <div className="text-[16px] font-semibold">
                    Invoice {completedInvoice.invoiceNumber} created
                  </div>
                  <div className="text-[14px]">
                    Stock updated automatically. Say “Print receipt” or “New bill”.
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] text-[#64748B]">Receipt width:</span>
                  <div className="inline-flex rounded-md border border-[#CBD5E1] p-0.5 bg-[#F8FAFC]">
                    {(['58mm', '80mm'] as ReceiptSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setReceiptSize(sz)}
                        className={cn(
                          'min-h-[36px] px-3 rounded text-[14px] font-medium',
                          receiptSize === sz ? 'bg-[#15803D] text-white' : 'text-[#334155]'
                        )}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[13px] text-[#64748B]">Uses browser print dialog (no direct driver)</p>
              </div>

              <div className="bg-[#F1F5F9] rounded-lg p-3 overflow-auto max-h-[340px] pos-scroll">
                <ReceiptPaper invoice={completedInvoice} settings={settings} size={receiptSize} />
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="outline" onClick={triggerPrint}>
                  <Printer className="w-4 h-4" />
                  Print Receipt
                </Button>
                <Button variant="primary" onClick={finishAndClose}>
                  Start New Bill
                </Button>
              </div>
            </div>
          )}
        </Modal>

        {/* Dedicated Print Root */}
        {completedInvoice && (
          <div className="print-receipt-root">
            <ReceiptPaper invoice={completedInvoice} settings={settings} size={receiptSize} />
          </div>
        )}

        <ConfirmDialog
          open={confirmPrintOpen}
          title="Print Receipt?"
          message={`Say “Confirm” or click Print Now for invoice ${completedInvoice?.invoiceNumber ?? ''} (${receiptSize}).`}
          confirmLabel="Print Now"
          variant="primary"
          onCancel={() => setConfirmPrintOpen(false)}
          onConfirm={() => {
            setConfirmPrintOpen(false);
            window.setTimeout(() => window.print(), 100);
          }}
        />
      </>
    );
  }
);
