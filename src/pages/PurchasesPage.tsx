import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';
import type { PurchaseItem } from '../types';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select } from '../components/ui';
import { formatDate, toDateInputValue } from '../utils/date';
import { calculateLineTotalPaise, formatINR, formatQty, rupeesToPaise } from '../utils/money';

export function PurchasesPage() {
  const purchases = useAppStore((s) => s.purchases);
  const products = useAppStore((s) => s.products);
  const settings = useAppStore((s) => s.settings);
  const addPurchase = useAppStore((s) => s.addPurchase);
  const markPurchasePaid = useAppStore((s) => s.markPurchasePaid);
  const showToast = useToastStore((s) => s.showToast);

  const sym = settings.currencySymbol || '₹';

  const [open, setOpen] = useState(false);
  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [date, setDate] = useState(toDateInputValue());
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'pending'>('paid');
  const [lines, setLines] = useState<Array<{ productId: string; quantity: string; unitCost: string }>>([
    { productId: products[0]?.id ?? '', quantity: '10', unitCost: String((products[0]?.purchasePricePaise ?? 0) / 100) },
  ]);
  const [err, setErr] = useState('');

  const addLine = () => {
    const p = products[0];
    if (!p) return;
    setLines((prev) => [
      ...prev,
      { productId: p.id, quantity: '5', unitCost: String(p.purchasePricePaise / 100) },
    ]);
  };

  const totalPaise = lines.reduce((acc, l) => {
    const qty = parseFloat(l.quantity) || 0;
    const costPaise = rupeesToPaise(l.unitCost || 0);
    return acc + calculateLineTotalPaise(costPaise, qty);
  }, 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!supplierName.trim()) {
      setErr('Supplier name is required.');
      return;
    }

    const items: PurchaseItem[] = [];
    for (const l of lines) {
      const prod = products.find((p) => p.id === l.productId);
      const qty = parseFloat(l.quantity);
      const costPaise = rupeesToPaise(l.unitCost);
      if (!prod || Number.isNaN(qty) || qty <= 0 || costPaise <= 0) {
        setErr('Each item needs a valid product, quantity, and unit cost.');
        return;
      }
      items.push({
        productId: prod.id,
        productName: prod.name,
        unit: prod.unit,
        quantity: qty,
        unitCostPaise: costPaise,
        lineTotalPaise: calculateLineTotalPaise(costPaise, qty),
      });
    }

    const purchase = addPurchase({
      supplierName: supplierName.trim(),
      supplierPhone: supplierPhone.trim() || undefined,
      date,
      items,
      totalPaise: items.reduce((acc, i) => acc + i.lineTotalPaise, 0),
      paymentStatus,
    });
    showToast({
      title: `Purchase ${purchase.purchaseNumber} recorded`,
      description: 'Product stock and purchase costs updated.',
      type: 'success',
    });
    setOpen(false);
    setSupplierName('');
    setSupplierPhone('');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Purchases"
        subtitle="Record wholesale market purchases to automatically increase stock"
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setErr('');
              setDate(toDateInputValue());
              setOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            New Purchase
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                <th className="py-3 px-4">PO #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
              {purchases.map((pur) => (
                <tr key={pur.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 px-4 font-semibold tabular-nums whitespace-nowrap">
                    {pur.purchaseNumber}
                  </td>
                  <td className="py-3 px-4 text-[#475569] tabular-nums whitespace-nowrap">
                    {formatDate(pur.date)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#111827]">{pur.supplierName}</div>
                    {pur.supplierPhone && (
                      <div className="text-[13px] text-[#64748B]">{pur.supplierPhone}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-[#475569] text-[14px]">
                    {pur.items.map((i) => `${i.productName} (${formatQty(i.quantity)} ${i.unit})`).join(', ')}
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={pur.paymentStatus === 'paid' ? 'success' : 'warning'}>
                      {pur.paymentStatus}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums">
                    {formatINR(pur.totalPaise, { symbol: sym })}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {pur.paymentStatus === 'pending' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          markPurchasePaid(pur.id);
                          showToast({ title: `${pur.purchaseNumber} marked paid`, type: 'success' });
                        }}
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                        Mark Paid
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record New Purchase"
        description="Adding a purchase updates stock levels and cost prices."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="sup-name">Supplier Name *</Label>
              <Input
                id="sup-name"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="Ernakulam Market Wholesale"
              />
            </div>
            <div>
              <Label htmlFor="sup-phone">Phone (Optional)</Label>
              <Input
                id="sup-phone"
                value={supplierPhone}
                onChange={(e) => setSupplierPhone(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="sup-date">Purchase Date</Label>
              <Input id="sup-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="sup-status">Payment Status</Label>
              <Select
                id="sup-status"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as 'paid' | 'pending')}
              >
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="mb-0">Items Purchased</Label>
              <Button size="sm" variant="outline" onClick={addLine}>
                <Plus className="w-4 h-4" /> Add Row
              </Button>
            </div>
            {lines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-5">
                  <Select
                    value={line.productId}
                    onChange={(e) => {
                      const prod = products.find((p) => p.id === e.target.value);
                      setLines((prev) =>
                        prev.map((row, i) =>
                          i === idx
                            ? {
                                ...row,
                                productId: e.target.value,
                                unitCost: prod ? String(prod.purchasePricePaise / 100) : row.unitCost,
                              }
                            : row
                        )
                      );
                    }}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.unit})
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    step="any"
                    min="0.01"
                    placeholder="Qty"
                    value={line.quantity}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, quantity: e.target.value } : row))
                      )
                    }
                    className="tabular-nums"
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    step="any"
                    min="0.01"
                    placeholder={`Cost (${sym})`}
                    value={line.unitCost}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, unitCost: e.target.value } : row))
                      )
                    }
                    className="tabular-nums"
                  />
                </div>
                <div className="col-span-1 flex justify-end">
                  <button
                    type="button"
                    disabled={lines.length === 1}
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded text-[#DC2626] disabled:opacity-30"
                    aria-label="Remove row"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
            <span className="text-[16px] font-medium">Total Purchase Amount</span>
            <span className="text-[22px] font-bold text-[#111827] tabular-nums">
              {formatINR(totalPaise, { symbol: sym })}
            </span>
          </div>

          {err && <p className="text-[14px] text-[#DC2626]">{err}</p>}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Purchase
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
