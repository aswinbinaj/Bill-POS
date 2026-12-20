import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ExpenseCategory } from '../types';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select } from '../components/ui';
import { formatDate, toDateInputValue } from '../utils/date';
import { formatINR, rupeesToPaise } from '../utils/money';

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  transport: 'Transport / Freight',
  electricity: 'Electricity',
  rent: 'Shop Rent',
  packaging: 'Bags & Packaging',
  staff_tea: 'Tea & Refreshments',
  maintenance: 'Maintenance',
  salary: 'Staff Wages',
  other: 'Other',
};

export function ExpensesPage() {
  const expenses = useAppStore((s) => s.expenses);
  const settings = useAppStore((s) => s.settings);
  const staff = useAppStore((s) => s.staff);
  const addExpense = useAppStore((s) => s.addExpense);
  const deleteExpense = useAppStore((s) => s.deleteExpense);
  const showToast = useToastStore((s) => s.showToast);

  const sym = settings.currencySymbol || '₹';

  const [catFilter, setCatFilter] = useState<'all' | ExpenseCategory>('all');
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('transport');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(toDateInputValue());
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'card'>('cash');
  const [err, setErr] = useState('');

  const filtered = useMemo(
    () => expenses.filter((e) => catFilter === 'all' || e.category === catFilter),
    [expenses, catFilter]
  );

  const totalPaise = filtered.reduce((acc, e) => acc + e.amountPaise, 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const paise = rupeesToPaise(amount);
    if (!title.trim() || paise <= 0) {
      setErr('Enter a valid expense title and amount.');
      return;
    }
    const createdBy = staff.find((s) => s.id === settings.activeCashierId)?.name ?? 'Staff';
    addExpense({
      date,
      category,
      title: title.trim(),
      amountPaise: paise,
      paymentMethod,
      createdBy,
    });
    showToast({ title: 'Expense recorded', type: 'success' });
    setOpen(false);
    setTitle('');
    setAmount('');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Expenses"
        subtitle={`Total shown: ${formatINR(totalPaise, { symbol: sym })} (${filtered.length} entries)`}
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
            Add Expense
          </Button>
        }
      />

      <Card className="p-3.5 flex items-center gap-3">
        <div className="max-w-xs w-full">
          <Select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'all' | ExpenseCategory)}
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Expense Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Recorded By</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
              {filtered.map((exp) => (
                <tr key={exp.id}>
                  <td className="py-3 px-4 text-[#475569] tabular-nums whitespace-nowrap">
                    {formatDate(exp.date)}
                  </td>
                  <td className="py-3 px-4 font-medium text-[#111827]">{exp.title}</td>
                  <td className="py-3 px-4">
                    <Badge variant="neutral">{CATEGORY_LABELS[exp.category]}</Badge>
                  </td>
                  <td className="py-3 px-4 uppercase text-[13px] font-medium text-[#334155]">
                    {exp.paymentMethod}
                  </td>
                  <td className="py-3 px-4 text-[#64748B]">{exp.createdBy}</td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums text-[#DC2626]">
                    {formatINR(exp.amountPaise, { symbol: sym })}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-[#DC2626] hover:bg-[#FEE2E2]"
                      onClick={() => {
                        deleteExpense(exp.id);
                        showToast({ title: 'Expense deleted', type: 'info' });
                      }}
                      aria-label={`Delete ${exp.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Expense" maxWidth="max-w-md">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <Label htmlFor="exp-title">Description *</Label>
            <Input
              id="exp-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Morning auto freight"
            />
          </div>
          <div>
            <Label htmlFor="exp-cat">Category</Label>
            <Select
              id="exp-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            >
              {Object.entries(CATEGORY_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="exp-amt">Amount ({sym}) *</Label>
              <Input
                id="exp-amt"
                type="number"
                step="any"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="tabular-nums"
              />
            </div>
            <div>
              <Label htmlFor="exp-date">Date</Label>
              <Input
                id="exp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="exp-pay">Payment Method</Label>
            <Select
              id="exp-pay"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'upi' | 'card')}
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
            </Select>
          </div>
          {err && <p className="text-[14px] text-[#DC2626]">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Expense
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
