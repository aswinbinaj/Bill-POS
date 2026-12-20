import React, { useMemo, useState } from 'react';
import { AlertTriangle, SlidersHorizontal, Search } from 'lucide-react';
import type { Product, StockMovementType } from '../types';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select } from '../components/ui';
import { formatDateTime } from '../utils/date';
import { formatQty } from '../utils/money';

export function InventoryPage() {
  const products = useAppStore((s) => s.products);
  const invoices = useAppStore((s) => s.invoices);
  const stockMovements = useAppStore((s) => s.stockMovements);
  const adjustStock = useAppStore((s) => s.adjustStock);
  const showToast = useToastStore((s) => s.showToast);

  const [search, setSearch] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [tab, setTab] = useState<'stock' | 'movements'>('stock');
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjType, setAdjType] = useState<StockMovementType>('wastage');
  const [adjQty, setAdjQty] = useState('');
  const [adjReason, setAdjReason] = useState('');
  const [adjError, setAdjError] = useState('');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .map((p) => {
        const soldQty = invoices
          .filter((inv) => inv.status === 'completed')
          .reduce(
            (acc, inv) =>
              acc + inv.items.filter((it) => it.productId === p.id).reduce((s, it) => s + it.quantity, 0),
            0
          );
        const purchasedQty = stockMovements
          .filter((m) => m.productId === p.id && m.type === 'purchase')
          .reduce((acc, m) => acc + Math.max(0, m.quantityDelta), 0);
        const damagedQty = stockMovements
          .filter((m) => m.productId === p.id && m.type === 'damaged')
          .reduce((acc, m) => acc + Math.abs(m.quantityDelta), 0);
        const wastageQty = stockMovements
          .filter((m) => m.productId === p.id && m.type === 'wastage')
          .reduce((acc, m) => acc + Math.abs(m.quantityDelta), 0);

        return { product: p, soldQty, purchasedQty, damagedQty, wastageQty };
      })
      .filter((r) => {
        if (onlyLow && r.product.stock > r.product.minStock) return false;
        if (!q) return true;
        return (
          r.product.name.toLowerCase().includes(q) ||
          r.product.malayalamName.toLowerCase().includes(q) ||
          r.product.code.toLowerCase().includes(q)
        );
      });
  }, [products, invoices, stockMovements, search, onlyLow]);

  const lowCount = products.filter((p) => p.isActive && p.stock <= p.minStock).length;

  const handleAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const raw = parseFloat(adjQty);
    if (Number.isNaN(raw) || raw <= 0) {
      setAdjError('Enter a valid quantity greater than zero.');
      return;
    }
    const delta = adjType === 'purchase' || adjType === 'opening' ? raw : -raw;
    const finalDelta = adjType === 'adjustment' ? raw : delta;
    adjustStock({
      productId: adjustTarget.id,
      type: adjType,
      quantityDelta: finalDelta,
      reason: adjReason || `${adjType} entry`,
    });
    showToast({ title: `Stock updated for ${adjustTarget.name}`, type: 'success' });
    setAdjustTarget(null);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventory"
        subtitle={`${lowCount} product${lowCount === 1 ? '' : 's'} at or below minimum stock alert`}
        actions={
          <div className="flex gap-2">
            <Button
              variant={tab === 'stock' ? 'primary' : 'outline'}
              onClick={() => setTab('stock')}
            >
              Stock Summary
            </Button>
            <Button
              variant={tab === 'movements' ? 'primary' : 'outline'}
              onClick={() => setTab('movements')}
            >
              Movement Log
            </Button>
          </div>
        }
      />

      {lowCount > 0 && (
        <div className="rounded-lg bg-[#FEF3C7] border border-[#FDE68A] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[#92400E]">
          <div className="flex items-center gap-2 text-[15px] font-medium">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            {lowCount} item{lowCount === 1 ? '' : 's'} need restocking soon.
          </div>
          <Button size="sm" variant="outline" onClick={() => setOnlyLow((v) => !v)}>
            {onlyLow ? 'Show All Products' : 'Filter Low Stock'}
          </Button>
        </div>
      )}

      {tab === 'stock' ? (
        <>
          <Card className="p-3.5">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search inventory..."
                className="pl-10"
              />
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4 text-right">Opening</th>
                    <th className="py-3 px-4 text-right">Purchased</th>
                    <th className="py-3 px-4 text-right">Sold</th>
                    <th className="py-3 px-4 text-right">Damaged</th>
                    <th className="py-3 px-4 text-right">Wastage</th>
                    <th className="py-3 px-4 text-right">Current Stock</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
                  {rows.map(({ product: p, soldQty, purchasedQty, damagedQty, wastageQty }) => {
                    const isLow = p.stock <= p.minStock;
                    return (
                      <tr key={p.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-[#111827]">{p.name}</div>
                          <div className="text-[13px] text-[#64748B]">{p.malayalamName}</div>
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-[#64748B]">
                          {formatQty(p.openingStock)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-[#15803D]">
                          {formatQty(purchasedQty)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-[#334155]">
                          {formatQty(soldQty)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-[#DC2626]">
                          {formatQty(damagedQty)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-[#D97706]">
                          {formatQty(wastageQty)}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <Badge variant={isLow ? 'warning' : 'success'} className="tabular-nums">
                            {formatQty(p.stock)} {p.unit}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setAdjustTarget(p);
                              setAdjType('wastage');
                              setAdjQty('');
                              setAdjReason('');
                              setAdjError('');
                            }}
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                            Adjust
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Change</th>
                  <th className="py-3 px-4 text-right">New Stock</th>
                  <th className="py-3 px-4">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
                {stockMovements.slice(0, 80).map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 px-4 text-[#64748B] whitespace-nowrap tabular-nums">
                      {formatDateTime(m.createdAt)}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#111827]">{m.productName}</td>
                    <td className="py-2.5 px-4">
                      <Badge
                        variant={
                          m.type === 'purchase' || m.type === 'sale_cancel'
                            ? 'success'
                            : m.type === 'damaged' || m.type === 'wastage'
                            ? 'danger'
                            : 'neutral'
                        }
                      >
                        {m.type.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-semibold tabular-nums ${
                        m.quantityDelta > 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                      }`}
                    >
                      {m.quantityDelta > 0 ? '+' : ''}
                      {formatQty(m.quantityDelta)} {m.unit}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums">
                      {formatQty(m.newStock)} {m.unit}
                    </td>
                    <td className="py-2.5 px-4 text-[#475569]">{m.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={`Adjust Stock — ${adjustTarget?.name ?? ''}`}
        description={`Current stock: ${adjustTarget ? formatQty(adjustTarget.stock) : 0} ${adjustTarget?.unit ?? ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <div>
            <Label htmlFor="adj-type">Adjustment Type</Label>
            <Select
              id="adj-type"
              value={adjType}
              onChange={(e) => setAdjType(e.target.value as StockMovementType)}
            >
              <option value="wastage">Wastage (Deduct)</option>
              <option value="damaged">Damaged Stock (Deduct)</option>
              <option value="adjustment">Manual Addition (Add)</option>
              <option value="purchase">Quick Stock-in (Add)</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="adj-qty">Quantity ({adjustTarget?.unit})</Label>
            <Input
              id="adj-qty"
              type="number"
              step="any"
              min="0.01"
              value={adjQty}
              onChange={(e) => setAdjQty(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="adj-reason">Reason</Label>
            <Input
              id="adj-reason"
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder="e.g. Overripe produce sorted out"
            />
          </div>
          {adjError && <p className="text-[14px] text-[#DC2626]">{adjError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAdjustTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Adjustment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
