import { useMemo, useState } from 'react';
import { Search, Eye, Printer, Ban, Receipt } from 'lucide-react';
import type { Invoice, PaymentMethod, ReceiptSize } from '../types';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Input, Modal, PageHeader, Select } from '../components/ui';
import { ReceiptPaper } from '../components/ReceiptPreview';
import { formatDateTime, isWithinDateRange } from '../utils/date';
import { formatINR, formatQty } from '../utils/money';

export function SalesHistoryPage() {
  const invoices = useAppStore((s) => s.invoices);
  const settings = useAppStore((s) => s.settings);
  const cancelInvoice = useAppStore((s) => s.cancelInvoice);
  const showToast = useToastStore((s) => s.showToast);
  const sym = settings.currencySymbol || '₹';

  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [receiptSize, setReceiptSize] = useState<ReceiptSize>(settings.receiptSize);
  const [cancelTarget, setCancelTarget] = useState<Invoice | null>(null);
  const [printConfirmOpen, setPrintConfirmOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (paymentFilter !== 'all' && inv.paymentMethod !== paymentFilter) return false;
      if (!isWithinDateRange(inv.createdAt, fromDate || undefined, toDate || undefined)) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        (inv.customerName ?? '').toLowerCase().includes(q) ||
        (inv.customerPhone ?? '').toLowerCase().includes(q) ||
        inv.cashierName.toLowerCase().includes(q)
      );
    });
  }, [invoices, search, paymentFilter, fromDate, toDate]);

  const completedTotalPaise = filtered
    .filter((i) => i.status === 'completed')
    .reduce((acc, i) => acc + i.grandTotalPaise, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales History"
        subtitle={`${filtered.length} invoices • Completed total: ${formatINR(completedTotalPaise, { symbol: sym })}`}
      />

      <Card className="p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Invoice #, customer, cashier"
              className="pl-10"
            />
          </div>
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
          />
          <Input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To date"
          />
          <Select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as 'all' | PaymentMethod)}
            aria-label="Filter by payment method"
          >
            <option value="all">All Payments</option>
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="split">Split</option>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Receipt className="w-6 h-6" />}
            title="No invoices found"
            description="Try clearing your date or search filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Cashier / Customer</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
                {filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-semibold text-[#111827] tabular-nums whitespace-nowrap">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3 px-4 text-[#475569] tabular-nums whitespace-nowrap">
                      {formatDateTime(inv.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-[#111827] font-medium">{inv.cashierName}</div>
                      {inv.customerName && (
                        <div className="text-[13px] text-[#64748B]">{inv.customerName}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#475569] tabular-nums">{inv.items.length}</td>
                    <td className="py-3 px-4 uppercase text-[13px] font-semibold text-[#334155]">
                      {inv.paymentMethod}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={inv.status === 'completed' ? 'success' : 'danger'}>
                        {inv.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-[#111827] tabular-nums whitespace-nowrap">
                      {formatINR(inv.grandTotalPaise, { symbol: sym })}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setReceiptSize(settings.receiptSize);
                            setSelectedInvoice(inv);
                          }}
                        >
                          <Eye className="w-4 h-4" />
                          View
                        </Button>
                        {inv.status === 'completed' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-[#DC2626] hover:bg-[#FEE2E2]"
                            onClick={() => setCancelTarget(inv)}
                            aria-label={`Cancel ${inv.invoiceNumber}`}
                          >
                            <Ban className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Invoice Detail & Reprint Modal */}
      <Modal
        open={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        title={selectedInvoice ? `Invoice ${selectedInvoice.invoiceNumber}` : ''}
        description={selectedInvoice ? formatDateTime(selectedInvoice.createdAt) : ''}
        maxWidth="max-w-3xl"
      >
        {selectedInvoice && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Badge variant={selectedInvoice.status === 'completed' ? 'success' : 'danger'}>
                  {selectedInvoice.status}
                </Badge>
                <span className="text-[14px] text-[#64748B] uppercase">
                  {selectedInvoice.paymentMethod}
                </span>
              </div>
              <div className="border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
                {selectedInvoice.items.map((item, idx) => (
                  <div key={idx} className="px-3 py-2 flex justify-between text-[14px]">
                    <div>
                      <div className="font-medium text-[#111827]">{item.productName}</div>
                      <div className="text-[#64748B] tabular-nums">
                        {formatQty(item.quantity)} {item.unit} × {formatINR(item.unitPricePaise, { symbol: sym })}
                      </div>
                    </div>
                    <div className="font-semibold tabular-nums">
                      {formatINR(item.lineTotalPaise, { symbol: sym })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-[15px] space-y-1 pt-1">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Grand Total</span>
                  <span className="font-bold text-[18px] tabular-nums">
                    {formatINR(selectedInvoice.grandTotalPaise, { symbol: sym })}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Select
                  value={receiptSize}
                  onChange={(e) => setReceiptSize(e.target.value as ReceiptSize)}
                  className="w-auto min-w-[110px]"
                  aria-label="Receipt paper width"
                >
                  <option value="58mm">58mm</option>
                  <option value="80mm">80mm</option>
                </Select>
                <Button
                  variant="primary"
                  onClick={() => {
                    if (settings.confirmBeforePrint) setPrintConfirmOpen(true);
                    else window.print();
                  }}
                >
                  <Printer className="w-4 h-4" />
                  Reprint Receipt
                </Button>
              </div>
            </div>

            <div className="bg-[#F1F5F9] rounded-lg p-3 overflow-x-auto">
              <ReceiptPaper invoice={selectedInvoice} settings={settings} size={receiptSize} />
            </div>
          </div>
        )}
      </Modal>

      {selectedInvoice && (
        <div className="print-receipt-root">
          <ReceiptPaper invoice={selectedInvoice} settings={settings} size={receiptSize} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel Invoice ${cancelTarget?.invoiceNumber ?? ''}?`}
        message="This will mark the invoice as cancelled and automatically restore the sold item quantities back to inventory."
        confirmLabel="Cancel Invoice"
        variant="danger"
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) {
            cancelInvoice(cancelTarget.id, 'Cancelled from Sales History');
            showToast({
              title: `Invoice ${cancelTarget.invoiceNumber} cancelled`,
              description: 'Stock quantities restored to inventory.',
              type: 'warning',
            });
          }
          setCancelTarget(null);
        }}
      />

      <ConfirmDialog
        open={printConfirmOpen}
        title="Reprint Receipt?"
        message={`Open browser print dialog for ${selectedInvoice?.invoiceNumber ?? ''} (${receiptSize})?`}
        confirmLabel="Print"
        variant="primary"
        onCancel={() => setPrintConfirmOpen(false)}
        onConfirm={() => {
          setPrintConfirmOpen(false);
          window.setTimeout(() => window.print(), 100);
        }}
      />
    </div>
  );
}
