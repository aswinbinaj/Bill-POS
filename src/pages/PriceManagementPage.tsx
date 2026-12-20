import { useMemo, useState } from 'react';
import { Save, RotateCcw, Search } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { Button, Card, Input, PageHeader } from '../components/ui';
import { ProductImage } from '../components/ProductImage';
import { calculateMarginPercent, formatINR, rupeesToPaise } from '../utils/money';
import { cn } from '../utils/cn';

export function PriceManagementPage() {
  const products = useAppStore((s) => s.products);
  const settings = useAppStore((s) => s.settings);
  const bulkUpdateSellingPrices = useAppStore((s) => s.bulkUpdateSellingPrices);
  const showToast = useToastStore((s) => s.showToast);

  const sym = settings.currencySymbol || '₹';

  const [search, setSearch] = useState('');
  const [draftPrices, setDraftPrices] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.malayalamName.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q)
    );
  }, [products, search]);

  const changedEntries = useMemo(() => {
    return Object.entries(draftPrices)
      .map(([productId, val]) => {
        const prod = products.find((p) => p.id === productId);
        const nextPaise = rupeesToPaise(val);
        if (!prod || nextPaise <= 0 || nextPaise === prod.sellingPricePaise) return null;
        return { productId, newSellingPricePaise: nextPaise };
      })
      .filter((x): x is { productId: string; newSellingPricePaise: number } => Boolean(x));
  }, [draftPrices, products]);

  const handleSave = () => {
    if (changedEntries.length === 0) return;
    const count = bulkUpdateSellingPrices(changedEntries);
    setDraftPrices({});
    showToast({
      title: `Updated ${count} product price${count === 1 ? '' : 's'}`,
      description: 'Historical invoices retain their original selling prices.',
      type: 'success',
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Price Management"
        subtitle="Quickly update daily selling prices. Past invoices retain their original billed rates."
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={Object.keys(draftPrices).length === 0}
              onClick={() => setDraftPrices({})}
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </Button>
            <Button
              variant="primary"
              disabled={changedEntries.length === 0}
              onClick={handleSave}
            >
              <Save className="w-4 h-4" />
              Save Changes ({changedEntries.length})
            </Button>
          </div>
        }
      />

      <Card className="p-3.5">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product to update price..."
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
                <th className="py-3 px-4 text-right">Purchase Price</th>
                <th className="py-3 px-4 text-right">Current Selling</th>
                <th className="py-3 px-4 w-[180px]">New Selling ({sym})</th>
                <th className="py-3 px-4 text-right">Profit Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
              {filtered.map((p) => {
                const draftVal = draftPrices[p.id];
                const effectivePaise =
                  draftVal !== undefined && draftVal !== ''
                    ? rupeesToPaise(draftVal)
                    : p.sellingPricePaise;
                const isModified =
                  draftVal !== undefined &&
                  draftVal !== '' &&
                  effectivePaise > 0 &&
                  effectivePaise !== p.sellingPricePaise;
                const margin = calculateMarginPercent(p.purchasePricePaise, effectivePaise);

                return (
                  <tr key={p.id} className={cn(isModified && 'bg-[#F0FDF4]')}>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-3">
                        <ProductImage
                          src={p.imageUrl}
                          productId={p.id}
                          alt={p.name}
                          className="w-10 h-10 rounded-lg border border-[#E2E8F0] p-0.5 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#111827]">{p.name}</div>
                          <div className="text-[13px] text-[#64748B]">
                            {p.malayalamName} • per {p.unit}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-[#64748B]">
                      {formatINR(p.purchasePricePaise, { symbol: sym })}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-medium text-[#111827]">
                      {formatINR(p.sellingPricePaise, { symbol: sym })}
                    </td>
                    <td className="py-2 px-4">
                      <Input
                        type="number"
                        step="any"
                        min="1"
                        aria-label={`New selling price for ${p.name}`}
                        placeholder={String(p.sellingPricePaise / 100)}
                        value={draftVal ?? ''}
                        onChange={(e) =>
                          setDraftPrices((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        className="tabular-nums font-semibold"
                      />
                    </td>
                    <td
                      className={cn(
                        'py-2.5 px-4 text-right tabular-nums font-semibold',
                        margin < 10 ? 'text-[#DC2626]' : 'text-[#15803D]'
                      )}
                    >
                      {margin.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
