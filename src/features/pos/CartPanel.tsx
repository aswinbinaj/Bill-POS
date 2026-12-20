import { useState } from 'react';
import {
  Minus,
  Plus,
  Trash2,
  PauseCircle,
  CreditCard,
  Printer,
  ShoppingCart,
  Mic,
} from 'lucide-react';
import type { CartItem, ShopSettings } from '../../types';
import { Button, Input } from '../../components/ui';
import { ProductImage } from '../../components/ProductImage';
import { calculateBillTotals, formatINR, formatQty, roundQty } from '../../utils/money';
import { getUnitStep } from '../../utils/units';
import { cn } from '../../utils/cn';

interface CartPanelProps {
  items: CartItem[];
  discountType: 'flat' | 'percent';
  discountValue: number;
  settings: ShopSettings;
  highlightedProductId: string | null;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onDiscountChange: (type: 'flat' | 'percent', value: number) => void;
  onHoldBill: () => void;
  onClearBill: () => void;
  onCheckout: (autoPrint?: boolean) => void;
}

export function CartPanel({
  items,
  discountType,
  discountValue,
  settings,
  highlightedProductId,
  onUpdateQty,
  onRemoveItem,
  onDiscountChange,
  onHoldBill,
  onClearBill,
  onCheckout,
}: CartPanelProps) {
  const [showDiscountEdit, setShowDiscountEdit] = useState(false);

  const totals = calculateBillTotals({
    items,
    discountType,
    discountValue,
    taxEnabled: settings.taxEnabled,
    taxRatePercent: settings.taxRatePercent,
    roundOffEnabled: settings.roundOffEnabled,
  });

  const sym = settings.currencySymbol || '₹';
  const totalCount = items.length;

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg flex flex-col h-full min-h-0 overflow-hidden">
      {/* Cart Header */}
      <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-[#15803D]" />
          <h2 className="text-[18px] font-semibold text-[#111827]">Current Bill</h2>
          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[13px] font-medium text-[#334155] tabular-nums">
            {totalCount} {totalCount === 1 ? 'item' : 'items'}
          </span>
        </div>
        <button
          type="button"
          disabled={items.length === 0}
          onClick={onClearBill}
          className="text-[14px] font-medium text-[#DC2626] hover:text-[#B91C1C] disabled:opacity-40 px-2 py-1 rounded min-h-[36px]"
        >
          Clear Bill
        </button>
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto pos-scroll divide-y divide-[#E2E8F0]">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-12 px-4 text-center">
            <div className="w-14 h-14 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center mb-3">
              <Mic className="w-7 h-7" />
            </div>
            <p className="text-[17px] font-semibold text-[#111827]">Bill is empty</p>
            <p className="text-[15px] text-[#64748B] mt-1 max-w-xs">
              Press F2 and speak items like “1 kg apple and 2 kg orange”, or tap a product on the left.
            </p>
          </div>
        ) : (
          items.map((item) => {
            const step = getUnitStep(item.unit);
            const isHighlighted = highlightedProductId === item.productId;
            return (
              <div
                key={item.productId}
                className={cn(
                  'px-3.5 py-2.5 transition-colors',
                  isHighlighted ? 'bg-[#F0FDF4]' : 'bg-white'
                )}
              >
                <div className="flex items-start gap-2.5">
                  <ProductImage
                    src={item.imageUrl}
                    productId={item.productId}
                    alt={item.productName}
                    className="w-12 h-12 rounded-lg border border-[#E2E8F0] p-1 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[15px] font-semibold text-[#111827] truncate">
                            {item.productName}
                          </span>
                          {item.addedVia === 'voice' && (
                            <span
                              title="Added via voice"
                              className="inline-flex items-center text-[#15803D] shrink-0"
                            >
                              <Mic className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                        <div className="text-[13px] text-[#64748B] flex items-center gap-1.5 mt-0.5">
                          <span className="truncate">{item.malayalamName}</span>
                          <span>•</span>
                          <span className="tabular-nums whitespace-nowrap">
                            {formatINR(item.unitPricePaise, { symbol: sym })}/{item.unit}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[16px] font-bold text-[#111827] tabular-nums">
                          {formatINR(item.lineTotalPaise, { symbol: sym })}
                        </div>
                      </div>
                    </div>

                    {/* Quantity Controls */}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${item.productName}`}
                          onClick={() => onUpdateQty(item.productId, roundQty(item.quantity - step))}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#111827]"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <input
                          type="number"
                          step="any"
                          min="0.01"
                          aria-label={`Quantity for ${item.productName}`}
                          value={formatQty(item.quantity)}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!Number.isNaN(val) && val > 0) {
                              onUpdateQty(item.productId, val);
                            }
                          }}
                          className="w-[68px] min-h-[38px] px-1.5 text-center rounded-md border border-[#CBD5E1] text-[15px] font-semibold tabular-nums focus:border-[#15803D] focus:outline-none"
                        />
                        <span className="text-[13px] text-[#64748B] min-w-[28px]">{item.unit}</span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${item.productName}`}
                          onClick={() => onUpdateQty(item.productId, roundQty(item.quantity + step))}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#111827]"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        aria-label={`Remove ${item.productName}`}
                        onClick={() => onRemoveItem(item.productId)}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-md text-[#DC2626] hover:bg-[#FEE2E2]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Sticky Billing Summary */}
      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-3.5 shrink-0 rounded-b-lg space-y-2.5">
        <div className="space-y-1 text-[15px]">
          <div className="flex justify-between text-[#475569]">
            <span>Subtotal</span>
            <span className="tabular-nums font-medium text-[#111827]">
              {formatINR(totals.subtotalPaise, { symbol: sym })}
            </span>
          </div>

          <div className="flex justify-between items-center text-[#475569]">
            <button
              type="button"
              onClick={() => setShowDiscountEdit((v) => !v)}
              className="text-[#15803D] hover:underline text-[14px] font-medium"
            >
              {totals.discountPaise > 0
                ? `Discount (${discountType === 'percent' ? `${discountValue}%` : formatINR(totals.discountPaise, { symbol: sym })})`
                : '+ Add Discount'}
            </button>
            <span className="tabular-nums font-medium text-[#DC2626]">
              {totals.discountPaise > 0 ? `-${formatINR(totals.discountPaise, { symbol: sym })}` : `${sym}0`}
            </span>
          </div>

          {showDiscountEdit && (
            <div className="flex items-center gap-2 py-1">
              <select
                value={discountType}
                onChange={(e) =>
                  onDiscountChange(e.target.value as 'flat' | 'percent', discountValue)
                }
                aria-label="Discount type"
                className="min-h-[38px] px-2 rounded-md border border-[#CBD5E1] bg-white text-[14px]"
              >
                <option value="flat">Flat ({sym})</option>
                <option value="percent">Percent (%)</option>
              </select>
              <Input
                type="number"
                min="0"
                step="any"
                value={discountValue || ''}
                placeholder="0"
                onChange={(e) =>
                  onDiscountChange(discountType, parseFloat(e.target.value) || 0)
                }
                className="min-h-[38px] text-[15px] tabular-nums"
              />
              <Button size="sm" variant="outline" onClick={() => setShowDiscountEdit(false)}>
                Done
              </Button>
            </div>
          )}

          {settings.taxEnabled && (
            <div className="flex justify-between text-[#475569]">
              <span>
                {settings.taxLabel} ({settings.taxRatePercent}%)
              </span>
              <span className="tabular-nums font-medium text-[#111827]">
                {formatINR(totals.taxPaise, { symbol: sym })}
              </span>
            </div>
          )}

          {settings.roundOffEnabled && totals.roundOffPaise !== 0 && (
            <div className="flex justify-between text-[#64748B] text-[14px]">
              <span>Round-off</span>
              <span className="tabular-nums">
                {totals.roundOffPaise > 0 ? '+' : ''}
                {formatINR(totals.roundOffPaise, { decimals: 2, symbol: sym })}
              </span>
            </div>
          )}
        </div>

        {/* Grand Total — Large and bold 40-48px */}
        <div className="pt-2 border-t border-[#CBD5E1] flex items-baseline justify-between gap-2">
          <span className="text-[16px] font-semibold text-[#111827]">Grand Total</span>
          <span
            className="text-[40px] md:text-[44px] leading-none font-bold text-[#111827] tabular-nums tracking-tight"
            data-testid="grand-total"
          >
            {formatINR(totals.grandTotalPaise, { symbol: sym })}
          </span>
        </div>

        {/* Primary Action Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button
            variant="outline"
            size="md"
            disabled={items.length === 0}
            onClick={onHoldBill}
          >
            <PauseCircle className="w-4 h-4" />
            Hold Bill (F4)
          </Button>
          <Button
            variant="outline"
            size="md"
            disabled={items.length === 0}
            onClick={() => onCheckout(true)}
          >
            <Printer className="w-4 h-4" />
            Save & Print
          </Button>
          <Button
            variant="primary"
            size="lg"
            disabled={items.length === 0}
            onClick={() => onCheckout(false)}
            className="col-span-2 text-[17px] font-semibold"
          >
            <CreditCard className="w-5 h-5" />
            Checkout — {formatINR(totals.grandTotalPaise, { symbol: sym })} (F8)
          </Button>
        </div>
      </div>
    </div>
  );
}
