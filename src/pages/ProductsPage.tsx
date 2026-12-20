import React, { useMemo, useState } from 'react';
import { Plus, Search, Edit2, Power, Package } from 'lucide-react';
import type { Product, ProductUnit } from '../types';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { Badge, Button, Card, EmptyState, Input, Label, Modal, PageHeader, Select, Switch } from '../components/ui';
import { ProductImage } from '../components/ProductImage';
import { calculateMarginPercent, formatINR, formatQty, rupeesToPaise } from '../utils/money';

interface ProductFormState {
  code: string;
  name: string;
  malayalamName: string;
  aliases: string;
  categoryId: string;
  purchasePrice: string;
  sellingPrice: string;
  stock: string;
  minStock: string;
  unit: ProductUnit;
  isFrequent: boolean;
}

const EMPTY_FORM: ProductFormState = {
  code: '',
  name: '',
  malayalamName: '',
  aliases: '',
  categoryId: 'cat_fruits',
  purchasePrice: '',
  sellingPrice: '',
  stock: '0',
  minStock: '5',
  unit: 'kg',
  isFrequent: false,
};

export function ProductsPage() {
  const products = useAppStore((s) => s.products);
  const categories = useAppStore((s) => s.categories);
  const settings = useAppStore((s) => s.settings);
  const addProduct = useAppStore((s) => s.addProduct);
  const updateProduct = useAppStore((s) => s.updateProduct);
  const toggleProductActive = useAppStore((s) => s.toggleProductActive);
  const showToast = useToastStore((s) => s.showToast);

  const sym = settings.currencySymbol || '₹';

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
      if (statusFilter === 'active' && !p.isActive) return false;
      if (statusFilter === 'inactive' && p.isActive) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.malayalamName.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [products, search, catFilter, statusFilter]);

  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Other';

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id ?? 'cat_fruits' });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      code: p.code,
      name: p.name,
      malayalamName: p.malayalamName,
      aliases: p.aliases.join(', '),
      categoryId: p.categoryId,
      purchasePrice: String(p.purchasePricePaise / 100),
      sellingPrice: String(p.sellingPricePaise / 100),
      stock: String(p.stock),
      minStock: String(p.minStock),
      unit: p.unit,
      isFrequent: Boolean(p.isFrequent),
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim()) {
      setFormError('English product name is required.');
      return;
    }
    const sellingPaise = rupeesToPaise(form.sellingPrice);
    const purchasePaise = rupeesToPaise(form.purchasePrice);
    if (sellingPaise <= 0) {
      setFormError('Selling price must be greater than zero.');
      return;
    }

    const aliasList = form.aliases
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const payload = {
      code: form.code.trim().toUpperCase() || `PRD-${products.length + 1}`,
      name: form.name.trim(),
      malayalamName: form.malayalamName.trim() || form.name.trim(),
      aliases: aliasList.length > 0 ? aliasList : [form.name.trim().toLowerCase()],
      categoryId: form.categoryId,
      purchasePricePaise: purchasePaise,
      sellingPricePaise: sellingPaise,
      stock: Math.max(0, parseFloat(form.stock) || 0),
      minStock: Math.max(0, parseFloat(form.minStock) || 0),
      unit: form.unit,
      isFrequent: form.isFrequent,
    };

    if (editingId) {
      updateProduct(editingId, payload);
      showToast({ title: `Updated ${payload.name}`, type: 'success' });
    } else {
      addProduct({ ...payload, isActive: true });
      showToast({ title: `Added ${payload.name}`, type: 'success' });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Products"
        subtitle={`${products.length} products in catalogue with Malayalam names & voice aliases`}
        actions={
          <Button variant="primary" onClick={openAdd}>
            <Plus className="w-4 h-4" />
            Add Product
          </Button>
        }
      />

      <Card className="p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, Malayalam, code, alias..."
              className="pl-10"
            />
          </div>
          <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Disabled Only</option>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title="No products found"
            description="Adjust your search filter or add a new product."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Purchase</th>
                  <th className="py-3 px-4 text-right">Selling</th>
                  <th className="py-3 px-4 text-right">Margin</th>
                  <th className="py-3 px-4 text-right">Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
                {filtered.map((p) => {
                  const margin = calculateMarginPercent(p.purchasePricePaise, p.sellingPricePaise);
                  const low = p.stock <= p.minStock;
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4 text-[13px] text-[#64748B] tabular-nums whitespace-nowrap">
                        {p.code}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3">
                          <ProductImage
                            src={p.imageUrl}
                            productId={p.id}
                            alt={p.name}
                            className="w-11 h-11 rounded-lg border border-[#E2E8F0] p-0.5 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[#111827]">{p.name}</div>
                            <div className="text-[13px] text-[#64748B]">{p.malayalamName}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[#475569] whitespace-nowrap">{catName(p.categoryId)}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-[#64748B]">
                        {formatINR(p.purchasePricePaise, { symbol: sym })}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-[#111827]">
                        {formatINR(p.sellingPricePaise, { symbol: sym })}/{p.unit}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-[#15803D] font-medium">
                        {margin.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums">
                        <span className={low ? 'text-[#B45309] font-semibold' : 'text-[#111827]'}>
                          {formatQty(p.stock)} {p.unit}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <Badge variant={p.isActive ? 'success' : 'neutral'}>
                          {p.isActive ? 'Active' : 'Disabled'}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                            <Edit2 className="w-4 h-4" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={p.isActive ? `Disable ${p.name}` : `Enable ${p.name}`}
                            onClick={() => {
                              toggleProductActive(p.id);
                              showToast({
                                title: `${p.name} ${p.isActive ? 'disabled' : 'enabled'}`,
                                type: 'info',
                              });
                            }}
                          >
                            <Power className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Product' : 'Add Product'}
        description="Voice aliases allow both English and Malayalam commands to match this item."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="p-name">English Name *</Label>
              <Input
                id="p-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Apple"
              />
            </div>
            <div>
              <Label htmlFor="p-ml">Malayalam Name</Label>
              <Input
                id="p-ml"
                value={form.malayalamName}
                onChange={(e) => setForm({ ...form, malayalamName: e.target.value })}
                placeholder="e.g. ആപ്പിൾ"
              />
            </div>
            <div>
              <Label htmlFor="p-code">Product Code</Label>
              <Input
                id="p-code"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="FRT-015"
              />
            </div>
            <div>
              <Label htmlFor="p-cat">Category</Label>
              <Select
                id="p-cat"
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.malayalamName})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="p-buy">Purchase Price ({sym})</Label>
              <Input
                id="p-buy"
                type="number"
                step="any"
                min="0"
                value={form.purchasePrice}
                onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="p-sell">Selling Price ({sym}) *</Label>
              <Input
                id="p-sell"
                type="number"
                step="any"
                min="0"
                value={form.sellingPrice}
                onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="p-unit">Unit</Label>
              <Select
                id="p-unit"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value as ProductUnit })}
              >
                <option value="kg">Kilogram (kg)</option>
                <option value="g">Gram (g)</option>
                <option value="pcs">Pieces (pcs)</option>
                <option value="dozen">Dozen</option>
                <option value="bunch">Bunch</option>
                <option value="pack">Pack</option>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="p-stock">Stock</Label>
                <Input
                  id="p-stock"
                  type="number"
                  step="any"
                  min="0"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="p-min">Min Stock</Label>
                <Input
                  id="p-min"
                  type="number"
                  step="any"
                  min="0"
                  value={form.minStock}
                  onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="p-aliases">Voice Recognition Aliases (comma separated)</Label>
            <Input
              id="p-aliases"
              value={form.aliases}
              onChange={(e) => setForm({ ...form, aliases: e.target.value })}
              placeholder="apple, red apple, ആപ്പിൾ, appil"
            />
          </div>

          <Switch
            checked={form.isFrequent}
            onChange={(val) => setForm({ ...form, isFrequent: val })}
            label="Show in Frequently Sold strip on POS"
          />

          {formError && (
            <div className="rounded-md bg-[#FEE2E2] border border-[#FCA5A5] px-3 py-2 text-[14px] text-[#B91C1C]">
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingId ? 'Save Changes' : 'Add Product'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
