import { useMemo, useRef, useState } from 'react';
import { Search, Plus, Minus, ShoppingCart, Star, Package, Mic, MicOff, ArrowRight } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { usePosStore } from '../store/usePosStore';
import { useToastStore } from '../store/useToastStore';
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { VoiceControlPanel } from '../features/pos/VoiceControlPanel';
import { CartPanel } from '../features/pos/CartPanel';
import { CheckoutModal, type CheckoutVoiceHandle } from '../features/pos/CheckoutModal';
import { ConfirmDialog, Input } from '../components/ui';
import { ProductImage } from '../components/ProductImage';
import { calculateBillTotals, formatINR, formatQty, roundQty } from '../utils/money';
import { getUnitStep } from '../utils/units';
import { cn } from '../utils/cn';

export function NewBillPage() {
  const products = useAppStore((s) => s.products);
  const categories = useAppStore((s) => s.categories);
  const settings = useAppStore((s) => s.settings);
  const staff = useAppStore((s) => s.staff);
  const completeSale = useAppStore((s) => s.completeSale);
  const holdBill = useAppStore((s) => s.holdBill);

  const cart = usePosStore((s) => s.cart);
  const discountType = usePosStore((s) => s.discountType);
  const discountValue = usePosStore((s) => s.discountValue);
  const customerName = usePosStore((s) => s.customerName);
  const customerPhone = usePosStore((s) => s.customerPhone);
  const voiceLanguage = usePosStore((s) => s.voiceLanguage);
  const setVoiceLanguage = usePosStore((s) => s.setVoiceLanguage);
  const lastHighlightedProductId = usePosStore((s) => s.lastHighlightedProductId);
  const addToCart = usePosStore((s) => s.addToCart);
  const setCartItemQuantity = usePosStore((s) => s.setCartItemQuantity);
  const removeFromCart = usePosStore((s) => s.removeFromCart);
  const setCustomer = usePosStore((s) => s.setCustomer);
  const setDiscount = usePosStore((s) => s.setDiscount);
  const clearCart = usePosStore((s) => s.clearCart);
  const checkoutOpen = usePosStore((s) => s.checkoutOpen);
  const setCheckoutOpen = usePosStore((s) => s.setCheckoutOpen);

  const showToast = useToastStore((s) => s.showToast);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [printAfterSave, setPrintAfterSave] = useState(false);
  const [mobileTab, setMobileTab] = useState<'products' | 'cart'>('products');

  const searchInputRef = useRef<HTMLInputElement>(null);
  const checkoutRef = useRef<CheckoutVoiceHandle>(null);

  const handleHoldBill = () => {
    if (cart.length === 0) return;
    const totals = calculateBillTotals({
      items: cart,
      discountType,
      discountValue,
      taxEnabled: settings.taxEnabled,
      taxRatePercent: settings.taxRatePercent,
      roundOffEnabled: settings.roundOffEnabled,
    });
    const cashierName = staff.find((s) => s.id === settings.activeCashierId)?.name ?? 'Cashier';
    holdBill({
      label: customerName ? customerName : `Held Bill (${cart.length} items)`,
      cashierName,
      customerName: customerName || undefined,
      customerPhone: customerPhone || undefined,
      items: cart.map((i) => ({ ...i })),
      discountType,
      discountValue,
      totalPaise: totals.grandTotalPaise,
    });
    clearCart();
    showToast({ title: 'Bill moved to Held Bills', type: 'info' });
  };

  const voice = useVoiceRecognition(voiceLanguage, {
    isCheckoutOpen: () => checkoutOpen,
    isReceiptViewOpen: () => Boolean(checkoutRef.current?.isReceiptViewOpen()),
    isPrintConfirmOpen: () => Boolean(checkoutRef.current?.isPrintConfirmOpen()),
    isClearConfirmOpen: () => clearConfirmOpen,
    onHoldBill: () => handleHoldBill(),
    onRequestClearBill: () => {
      if (cart.length > 0) setClearConfirmOpen(true);
    },
    onConfirmClearBill: () => {
      clearCart();
      setClearConfirmOpen(false);
    },
    onCancelClearBill: () => setClearConfirmOpen(false),
    onOpenCheckout: (autoPrint) => {
      if (cart.length === 0) {
        showToast({ title: 'Add items before checkout', type: 'warning' });
        return;
      }
      setPrintAfterSave(autoPrint);
      setCheckoutOpen(true);
    },
    onSetPaymentMethod: (method) => {
      if (!checkoutOpen && cart.length > 0) {
        setPrintAfterSave(false);
        setCheckoutOpen(true);
        window.setTimeout(() => checkoutRef.current?.setPaymentMethod(method), 50);
      } else {
        checkoutRef.current?.setPaymentMethod(method);
      }
    },
    onSetAmountReceived: (amountRupees) => {
      if (!checkoutOpen && cart.length > 0) {
        setCheckoutOpen(true);
        window.setTimeout(() => checkoutRef.current?.setAmountReceived(amountRupees), 50);
      } else {
        checkoutRef.current?.setAmountReceived(amountRupees);
      }
    },
    onSetCustomerName: (name) => {
      setCustomer(name, customerPhone);
      checkoutRef.current?.setCustomerName(name);
    },
    onConfirmPayment: () => checkoutRef.current?.confirmPayment(),
    onCancelCheckout: () => setCheckoutOpen(false),
    onPrintReceipt: () => checkoutRef.current?.triggerPrint(),
    onConfirmPrint: () => checkoutRef.current?.confirmPrint(),
    onCancelPrint: () => checkoutRef.current?.cancelPrint(),
    onSetReceiptSize: (size) => checkoutRef.current?.setReceiptSize(size),
    onNewBill: () => {
      if (checkoutOpen && checkoutRef.current?.isReceiptViewOpen()) {
        checkoutRef.current.finishAndClose();
      } else {
        clearCart();
        setCheckoutOpen(false);
        setMobileTab('products');
      }
    },
    onSwitchLanguage: (lang) => setVoiceLanguage(lang),
  });

  const activeProducts = useMemo(() => products.filter((p) => p.isActive), [products]);
  const frequentProducts = useMemo(
    () => activeProducts.filter((p) => p.isFrequent).slice(0, 8),
    [activeProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeProducts.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.malayalamName.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [activeProducts, selectedCategory, searchQuery]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) map.set(item.productId, item.quantity);
    return map;
  }, [cart]);

  useKeyboardShortcuts({
    onF2: () => voice.toggleListening(),
    onF3: () => {
      setMobileTab('products');
      searchInputRef.current?.focus();
    },
    onF4: () => handleHoldBill(),
    onF8: () => {
      if (cart.length > 0) {
        setPrintAfterSave(false);
        setCheckoutOpen(true);
      }
    },
    onEscape: () => {
      if (voice.isListening) voice.stopListening();
      else if (clearConfirmOpen) setClearConfirmOpen(false);
      else if (checkoutOpen) setCheckoutOpen(false);
    },
  });

  const sym = settings.currencySymbol || '₹';

  const cartSummary = useMemo(
    () =>
      calculateBillTotals({
        items: cart,
        discountType,
        discountValue,
        taxEnabled: settings.taxEnabled,
        taxRatePercent: settings.taxRatePercent,
        roundOffEnabled: settings.roundOffEnabled,
      }),
    [cart, discountType, discountValue, settings.taxEnabled, settings.taxRatePercent, settings.roundOffEnabled]
  );

  return (
    <div className={cn('h-full flex flex-col gap-3', mobileTab === 'products' && cart.length > 0 && 'pb-20 lg:pb-0')}>
      {/* Mobile/Tablet Tab Switcher */}
      <div className="lg:hidden grid grid-cols-2 gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setMobileTab('products')}
          className={cn(
            'min-h-[44px] rounded-lg border font-medium text-[15px] flex items-center justify-center gap-2',
            mobileTab === 'products'
              ? 'bg-[#15803D] text-white border-[#15803D]'
              : 'bg-white text-[#334155] border-[#CBD5E1]'
          )}
        >
          <Package className="w-4 h-4" />
          Products & Voice
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('cart')}
          className={cn(
            'min-h-[44px] rounded-lg border font-medium text-[15px] flex items-center justify-center gap-2',
            mobileTab === 'cart'
              ? 'bg-[#15803D] text-white border-[#15803D]'
              : 'bg-white text-[#334155] border-[#CBD5E1]'
          )}
        >
          <ShoppingCart className="w-4 h-4" />
          Current Bill ({cart.length})
        </button>
      </div>

      {/* Main 55% / 45% Split POS Layout */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3.5">
        {/* Left Section — 55% width */}
        <section
          className={cn(
            'lg:w-[55%] flex flex-col gap-3 min-h-0',
            mobileTab !== 'products' && 'hidden lg:flex'
          )}
        >
          <VoiceControlPanel
            status={voice.status}
            isListening={voice.isListening}
            handsFree={voice.handsFree}
            onHandsFreeChange={voice.setHandsFree}
            language={voiceLanguage}
            onLanguageChange={(lang) => {
              setVoiceLanguage(lang);
            }}
            onToggleListening={voice.toggleListening}
            interimTranscript={voice.interimTranscript}
            transcriptInput={voice.transcriptInput}
            onTranscriptInputChange={voice.setTranscriptInput}
            onSubmitTranscript={(text) => void voice.processTranscript(text)}
            statusMessage={voice.statusMessage}
            lastResult={voice.lastResult}
            pendingConfirmation={voice.pendingConfirmation}
            onConfirmPending={voice.confirmPendingAction}
            onCancelPending={voice.cancelPendingAction}
            hasCartItems={cart.length > 0}
          />

          {/* Search + Category Filters */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-3 flex flex-col gap-2.5 flex-1 min-h-0">
            <div className="flex flex-col sm:flex-row gap-2 shrink-0">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search product (English, Malayalam or code) — F3"
                  aria-label="Search products"
                  className="pl-10"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap shrink-0 pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={cn(
                  'min-h-[36px] px-3.5 rounded-full text-[13px] font-medium border whitespace-nowrap shrink-0 transition-colors',
                  selectedCategory === 'all'
                    ? 'bg-[#15803D] text-white border-[#15803D]'
                    : 'bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                )}
              >
                All ({activeProducts.length})
              </button>
              {categories
                .filter((c) => c.isActive)
                .map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={cn(
                      'min-h-[36px] px-3.5 rounded-full text-[13px] font-medium border whitespace-nowrap shrink-0 transition-colors',
                      selectedCategory === cat.id
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                    )}
                  >
                    {cat.name}
                  </button>
                ))}
            </div>

            {/* Frequently Sold Quick Strip */}
            {!searchQuery && selectedCategory === 'all' && (
              <div className="shrink-0">
                <div className="flex items-center gap-1 text-[12px] font-medium text-[#64748B] mb-1">
                  <Star className="w-3.5 h-3.5 text-[#D97706]" />
                  Frequently Sold
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap">
                  {frequentProducts.map((p) => (
                    <button
                      key={`freq_${p.id}`}
                      type="button"
                      onClick={() => addToCart(p, 1, 'manual')}
                      className="min-h-[34px] px-2 py-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] text-[#166534] hover:bg-[#DCFCE7] text-[13px] font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5"
                    >
                      <ProductImage
                        src={p.imageUrl}
                        productId={p.id}
                        alt={p.name}
                        className="w-5 h-5 rounded-full border border-[#BBF7D0] shrink-0"
                      />
                      <span>{p.name.split(' (')[0]}</span>
                      <span className="tabular-nums text-[12px] opacity-80">
                        {formatINR(p.sellingPricePaise, { symbol: sym })}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Premium Studio Photo Product Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto pos-scroll pr-0.5">
              {filteredProducts.length === 0 ? (
                <div className="py-12 text-center text-[#64748B] text-[15px]">
                  No products match “{searchQuery}”.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {filteredProducts.map((p) => {
                    const inCartQty = cartQtyMap.get(p.id);
                    const isLowStock = p.stock <= p.minStock;
                    const step = getUnitStep(p.unit);
                    return (
                      <div
                        key={p.id}
                        onClick={() => !inCartQty && addToCart(p, 1, 'manual')}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if ((e.key === 'Enter' || e.key === ' ') && !inCartQty) {
                            e.preventDefault();
                            addToCart(p, 1, 'manual');
                          }
                        }}
                        className={cn(
                          'group text-left rounded-xl border transition-all flex flex-col justify-between bg-white overflow-hidden cursor-pointer select-none',
                          inCartQty
                            ? 'border-[#15803D] ring-1 ring-[#15803D]/20'
                            : 'border-[#E2E8F0] hover:border-[#15803D]/70 hover:shadow-sm'
                        )}
                      >
                        {/* Studio Photo Frame */}
                        <div className="relative bg-white aspect-[4/3] w-full flex items-center justify-center p-2 border-b border-[#F1F5F9]">
                          <ProductImage
                            src={p.imageUrl}
                            productId={p.id}
                            alt={p.name}
                            className="w-full h-full max-h-[112px] transition-transform duration-150 group-hover:scale-105"
                          />
                          {isLowStock && (
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-[10px] font-semibold">
                              Low
                            </span>
                          )}
                          {inCartQty && (
                            <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-[#15803D] text-white text-[11px] font-semibold tabular-nums">
                              {formatQty(inCartQty)} {p.unit}
                            </span>
                          )}
                        </div>

                        {/* Details & Quick Stepper */}
                        <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            <div className="text-[14px] sm:text-[15px] font-semibold text-[#111827] leading-snug line-clamp-2">
                              {p.name}
                            </div>
                            <div className="text-[12px] text-[#64748B] truncate mt-0.5">
                              {p.malayalamName}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-1.5">
                            <div>
                              <div className="text-[15px] sm:text-[16px] font-bold text-[#111827] tabular-nums leading-none">
                                {formatINR(p.sellingPricePaise, { symbol: sym })}
                                <span className="text-[11px] font-normal text-[#64748B]">/{p.unit}</span>
                              </div>
                              <div
                                className={cn(
                                  'text-[11px] tabular-nums mt-0.5',
                                  isLowStock ? 'text-[#B45309] font-medium' : 'text-[#64748B]'
                                )}
                              >
                                {formatQty(p.stock)} {p.unit} left
                              </div>
                            </div>

                            {inCartQty ? (
                              <div
                                className="inline-flex items-center rounded-lg border border-[#15803D] bg-[#15803D] text-white overflow-hidden shrink-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  aria-label={`Decrease ${p.name}`}
                                  onClick={() => setCartItemQuantity(p.id, roundQty(inCartQty - step))}
                                  className="min-h-[34px] min-w-[30px] flex items-center justify-center hover:bg-[#166534]"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="px-1.5 text-[12px] font-bold tabular-nums min-w-[26px] text-center">
                                  {formatQty(inCartQty)}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Increase ${p.name}`}
                                  onClick={() => setCartItemQuantity(p.id, roundQty(inCartQty + step))}
                                  className="min-h-[34px] min-w-[30px] flex items-center justify-center hover:bg-[#166534]"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label={`Add ${p.name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  addToCart(p, 1, 'manual');
                                }}
                                className="min-h-[34px] px-2.5 rounded-lg border border-[#15803D] bg-[#F0FDF4] text-[#15803D] hover:bg-[#15803D] hover:text-white text-[13px] font-semibold transition-colors flex items-center gap-0.5 shrink-0"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Add
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Right Section — 45% width */}
        <section
          className={cn(
            'lg:w-[45%] flex flex-col min-h-0',
            mobileTab !== 'cart' && 'hidden lg:flex'
          )}
        >
          <CartPanel
            items={cart}
            discountType={discountType}
            discountValue={discountValue}
            settings={settings}
            highlightedProductId={lastHighlightedProductId}
            onUpdateQty={setCartItemQuantity}
            onRemoveItem={removeFromCart}
            onDiscountChange={setDiscount}
            onHoldBill={handleHoldBill}
            onClearBill={() => setClearConfirmOpen(true)}
            onCheckout={(autoPrint) => {
              setPrintAfterSave(Boolean(autoPrint));
              setCheckoutOpen(true);
            }}
          />
        </section>
      </div>

      {/* Mobile Floating Voice Button + Sticky Cart Bar */}
      {mobileTab === 'products' && (
        <div className="lg:hidden fixed bottom-3 left-3 right-3 z-30 flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={voice.toggleListening}
            aria-label={voice.isListening ? 'Stop voice listening' : 'Start hands-free voice'}
            className={cn(
              'min-h-[54px] min-w-[54px] rounded-full shadow-lg flex items-center justify-center border transition-colors shrink-0',
              voice.isListening
                ? 'bg-[#DC2626] text-white border-[#DC2626]'
                : 'bg-[#15803D] text-white border-[#15803D]'
            )}
          >
            {voice.isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </button>

          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileTab('cart')}
              className="flex-1 min-h-[54px] px-4 rounded-full bg-[#111827] text-white shadow-lg flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-[#15803D] text-[12px] font-bold tabular-nums">
                  {cart.length}
                </span>
                <span className="text-[16px] font-bold tabular-nums truncate">
                  {formatINR(cartSummary.grandTotalPaise, { symbol: sym })}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#86EFAC] shrink-0">
                View Bill <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          )}
        </div>
      )}

      {/* Clear Bill Confirmation */}
      <ConfirmDialog
        open={clearConfirmOpen}
        title="Clear Current Bill?"
        message={`This will remove all ${cart.length} item${cart.length === 1 ? '' : 's'} from the active bill.`}
        confirmLabel="Clear Bill"
        variant="danger"
        onCancel={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          clearCart();
          setClearConfirmOpen(false);
          showToast({ title: 'Bill cleared', type: 'info' });
        }}
      />

      {/* Checkout & Receipt Modal */}
      <CheckoutModal
        ref={checkoutRef}
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={cart}
        discountType={discountType}
        discountValue={discountValue}
        settings={settings}
        defaultCustomerName={customerName}
        defaultCustomerPhone={customerPhone}
        openPrintAfterSave={printAfterSave}
        isVoiceListening={voice.isListening}
        interimTranscript={voice.interimTranscript}
        voiceStatusMessage={voice.statusMessage}
        onSubmitVoiceCommand={(text) => void voice.processTranscript(text)}
        onCompleteSale={(payload) => {
          const inv = completeSale({
            items: cart,
            discountType,
            discountValue,
            paymentMethod: payload.paymentMethod,
            splitPayment: payload.splitPayment,
            amountReceivedPaise: payload.amountReceivedPaise,
            customerName: payload.customerName,
            customerPhone: payload.customerPhone,
          });
          showToast({
            title: `Invoice ${inv.invoiceNumber} saved`,
            description: `Total ${formatINR(inv.grandTotalPaise, { symbol: sym })} • Stock updated`,
            type: 'success',
          });
          return inv;
        }}
        onFinished={() => {
          clearCart();
          setMobileTab('products');
        }}
      />
    </div>
  );
}
