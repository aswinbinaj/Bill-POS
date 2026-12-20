import type { Invoice, ReceiptSize, ShopSettings } from '../types';
import { formatDateTime } from '../utils/date';
import { formatINRFixed, formatQty } from '../utils/money';

interface ReceiptContentProps {
  invoice: Invoice;
  settings: ShopSettings;
  size: ReceiptSize;
}

export function ReceiptPaper({ invoice, settings, size }: ReceiptContentProps) {
  const isCompact = size === '58mm';
  const sym = settings.currencySymbol || '₹';

  return (
    <div
      className={`bg-white text-[#111827] font-sans ${
        isCompact ? 'receipt-paper-58 w-[240px] text-[11px]' : 'receipt-paper-80 w-[310px] text-[12px]'
      } mx-auto p-3 border border-[#E2E8F0] print:border-0 leading-snug`}
    >
      <div className="text-center border-b border-dashed border-[#64748B] pb-2 mb-2">
        <div className={`${isCompact ? 'text-[14px]' : 'text-[16px]'} font-bold`}>
          {settings.shopName}
        </div>
        {settings.shopMalayalamName && (
          <div className="text-[12px] font-medium mt-0.5">{settings.shopMalayalamName}</div>
        )}
        <div className="text-[#334155] mt-1">{settings.address}</div>
        <div className="text-[#334155]">Ph: {settings.phone}</div>
        {settings.gstNumber && (
          <div className="text-[#334155]">GSTIN: {settings.gstNumber}</div>
        )}
      </div>

      <div className="border-b border-dashed border-[#64748B] pb-2 mb-2 space-y-0.5">
        <div className="flex justify-between">
          <span>Invoice:</span>
          <span className="font-semibold tabular-nums">{invoice.invoiceNumber}</span>
        </div>
        <div className="flex justify-between">
          <span>Date:</span>
          <span className="tabular-nums">{formatDateTime(invoice.createdAt)}</span>
        </div>
        <div className="flex justify-between">
          <span>Cashier:</span>
          <span>{invoice.cashierName}</span>
        </div>
        {invoice.customerName && (
          <div className="flex justify-between">
            <span>Customer:</span>
            <span>{invoice.customerName}</span>
          </div>
        )}
        {invoice.customerPhone && (
          <div className="flex justify-between">
            <span>Mobile:</span>
            <span className="tabular-nums">{invoice.customerPhone}</span>
          </div>
        )}
      </div>

      <table className="w-full border-collapse mb-2">
        <thead>
          <tr className="border-b border-dashed border-[#64748B] text-left">
            <th className="py-1 font-semibold">Item</th>
            <th className="py-1 text-right font-semibold">Qty</th>
            <th className="py-1 text-right font-semibold">Rate</th>
            <th className="py-1 text-right font-semibold">Amt</th>
          </tr>
        </thead>
        <tbody className="border-b border-dashed border-[#64748B]">
          {invoice.items.map((item, idx) => (
            <tr key={`${item.productId}_${idx}`} className="align-top">
              <td className="py-1 pr-1">
                <div className="font-medium">{item.productName}</div>
                {!isCompact && (
                  <div className="text-[10px] text-[#475569]">{item.malayalamName}</div>
                )}
              </td>
              <td className="py-1 text-right tabular-nums whitespace-nowrap">
                {formatQty(item.quantity)} {item.unit}
              </td>
              <td className="py-1 text-right tabular-nums whitespace-nowrap">
                {(item.unitPricePaise / 100).toFixed(0)}
              </td>
              <td className="py-1 text-right tabular-nums font-medium whitespace-nowrap">
                {(item.lineTotalPaise / 100).toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="space-y-1 border-b border-dashed border-[#64748B] pb-2 mb-2">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatINRFixed(invoice.subtotalPaise, sym)}</span>
        </div>
        {invoice.discountPaise > 0 && (
          <div className="flex justify-between">
            <span>Discount</span>
            <span className="tabular-nums">-{formatINRFixed(invoice.discountPaise, sym)}</span>
          </div>
        )}
        {invoice.taxPaise > 0 && (
          <div className="flex justify-between">
            <span>
              {settings.taxLabel} ({invoice.taxRatePercent}%)
            </span>
            <span className="tabular-nums">{formatINRFixed(invoice.taxPaise, sym)}</span>
          </div>
        )}
        {invoice.roundOffPaise !== 0 && (
          <div className="flex justify-between">
            <span>Round-off</span>
            <span className="tabular-nums">{formatINRFixed(invoice.roundOffPaise, sym)}</span>
          </div>
        )}
        <div className="flex justify-between text-[15px] font-bold pt-1 border-t border-[#111827]">
          <span>TOTAL</span>
          <span className="tabular-nums">{formatINRFixed(invoice.grandTotalPaise, sym)}</span>
        </div>
      </div>

      <div className="space-y-0.5 border-b border-dashed border-[#64748B] pb-2 mb-2">
        <div className="flex justify-between">
          <span>Payment Mode:</span>
          <span className="font-semibold uppercase">{invoice.paymentMethod}</span>
        </div>
        {invoice.paymentMethod === 'split' && invoice.splitPayment && (
          <div className="text-[11px] text-[#334155] space-y-0.5 pl-2">
            {invoice.splitPayment.cashPaise > 0 && (
              <div className="flex justify-between">
                <span>Cash</span>
                <span className="tabular-nums">{formatINRFixed(invoice.splitPayment.cashPaise, sym)}</span>
              </div>
            )}
            {invoice.splitPayment.upiPaise > 0 && (
              <div className="flex justify-between">
                <span>UPI</span>
                <span className="tabular-nums">{formatINRFixed(invoice.splitPayment.upiPaise, sym)}</span>
              </div>
            )}
            {invoice.splitPayment.cardPaise > 0 && (
              <div className="flex justify-between">
                <span>Card</span>
                <span className="tabular-nums">{formatINRFixed(invoice.splitPayment.cardPaise, sym)}</span>
              </div>
            )}
          </div>
        )}
        <div className="flex justify-between">
          <span>Received:</span>
          <span className="tabular-nums">{formatINRFixed(invoice.amountReceivedPaise, sym)}</span>
        </div>
        {invoice.balancePaise > 0 && (
          <div className="flex justify-between font-medium">
            <span>Balance Returned:</span>
            <span className="tabular-nums">{formatINRFixed(invoice.balancePaise, sym)}</span>
          </div>
        )}
      </div>

      <div className="text-center text-[#334155] pt-1">
        <div className="font-medium">{settings.receiptFooterMessage}</div>
        <div className="text-[10px] mt-1">Printed via VoiceBill AI (Demo)</div>
      </div>
    </div>
  );
}
