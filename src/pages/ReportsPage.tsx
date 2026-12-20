import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { useAppStore } from '../store/useAppStore';
import { Button, Card, Input, PageHeader } from '../components/ui';
import { exportToCsv } from '../utils/csv';
import { formatDate, isWithinDateRange } from '../utils/date';
import { formatINR, formatQty, paiseToRupees } from '../utils/money';
import { cn } from '../utils/cn';

type ReportTab =
  | 'daily'
  | 'product'
  | 'category'
  | 'payment'
  | 'profit'
  | 'stock'
  | 'wastage'
  | 'expenses';

const TABS: Array<{ id: ReportTab; label: string }> = [
  { id: 'daily', label: 'Daily Sales' },
  { id: 'product', label: 'Product Sales' },
  { id: 'category', label: 'Category Sales' },
  { id: 'payment', label: 'Payment Modes' },
  { id: 'profit', label: 'Gross Profit' },
  { id: 'stock', label: 'Stock' },
  { id: 'wastage', label: 'Wastage' },
  { id: 'expenses', label: 'Expenses' },
];

export function ReportsPage() {
  const invoices = useAppStore((s) => s.invoices);
  const products = useAppStore((s) => s.products);
  const categories = useAppStore((s) => s.categories);
  const stockMovements = useAppStore((s) => s.stockMovements);
  const expenses = useAppStore((s) => s.expenses);
  const settings = useAppStore((s) => s.settings);
  const sym = settings.currencySymbol || '₹';

  const [tab, setTab] = useState<ReportTab>('daily');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const completedInvoices = useMemo(
    () =>
      invoices.filter(
        (i) => i.status === 'completed' && isWithinDateRange(i.createdAt, fromDate || undefined, toDate || undefined)
      ),
    [invoices, fromDate, toDate]
  );

  const dailyRows = useMemo(() => {
    const map = new Map<string, { date: string; bills: number; salesPaise: number; costPaise: number }>();
    for (const inv of completedInvoices) {
      const key = inv.createdAt.slice(0, 10);
      const entry = map.get(key) ?? { date: key, bills: 0, salesPaise: 0, costPaise: 0 };
      entry.bills += 1;
      entry.salesPaise += inv.grandTotalPaise;
      entry.costPaise += inv.items.reduce((s, it) => s + Math.round(it.purchasePricePaise * it.quantity), 0);
      map.set(key, entry);
    }
    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [completedInvoices]);

  const productRows = useMemo(() => {
    const map = new Map<string, { name: string; unit: string; qty: number; revenuePaise: number; costPaise: number }>();
    for (const inv of completedInvoices) {
      for (const it of inv.items) {
        const entry = map.get(it.productId) ?? {
          name: it.productName,
          unit: it.unit,
          qty: 0,
          revenuePaise: 0,
          costPaise: 0,
        };
        entry.qty += it.quantity;
        entry.revenuePaise += it.lineTotalPaise;
        entry.costPaise += Math.round(it.purchasePricePaise * it.quantity);
        map.set(it.productId, entry);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.revenuePaise - a.revenuePaise);
  }, [completedInvoices]);

  const categoryRows = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenuePaise: number }>();
    for (const inv of completedInvoices) {
      for (const it of inv.items) {
        const prod = products.find((p) => p.id === it.productId);
        const cat = categories.find((c) => c.id === prod?.categoryId);
        const key = cat?.name ?? 'Other';
        const entry = map.get(key) ?? { name: key, qty: 0, revenuePaise: 0 };
        entry.qty += it.quantity;
        entry.revenuePaise += it.lineTotalPaise;
        map.set(key, entry);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.revenuePaise - a.revenuePaise);
  }, [completedInvoices, products, categories]);

  const paymentRows = useMemo(() => {
    const map = new Map<string, { mode: string; bills: number; totalPaise: number }>();
    for (const inv of completedInvoices) {
      const entry = map.get(inv.paymentMethod) ?? {
        mode: inv.paymentMethod.toUpperCase(),
        bills: 0,
        totalPaise: 0,
      };
      entry.bills += 1;
      entry.totalPaise += inv.grandTotalPaise;
      map.set(inv.paymentMethod, entry);
    }
    return Array.from(map.values()).sort((a, b) => b.totalPaise - a.totalPaise);
  }, [completedInvoices]);

  const wastageRows = useMemo(
    () =>
      stockMovements.filter(
        (m) =>
          (m.type === 'wastage' || m.type === 'damaged') &&
          isWithinDateRange(m.createdAt, fromDate || undefined, toDate || undefined)
      ),
    [stockMovements, fromDate, toDate]
  );

  const expenseRows = useMemo(
    () =>
      expenses.filter((e) =>
        isWithinDateRange(`${e.date}T12:00:00`, fromDate || undefined, toDate || undefined)
      ),
    [expenses, fromDate, toDate]
  );

  const totalSalesPaise = completedInvoices.reduce((a, i) => a + i.grandTotalPaise, 0);
  const totalCostPaise = completedInvoices.reduce(
    (a, i) => a + i.items.reduce((s, it) => s + Math.round(it.purchasePricePaise * it.quantity), 0),
    0
  );
  const totalExpensePaise = expenseRows.reduce((a, e) => a + e.amountPaise, 0);
  const grossProfitPaise = totalSalesPaise - totalCostPaise;

  const handleExportCsv = () => {
    if (tab === 'daily' || tab === 'profit') {
      exportToCsv(
        `voicebill-${tab}-report.csv`,
        ['Date', 'Bills', 'Sales', 'Est Cost', 'Gross Profit'],
        dailyRows.map((r) => [
          r.date,
          r.bills,
          paiseToRupees(r.salesPaise).toFixed(2),
          paiseToRupees(r.costPaise).toFixed(2),
          paiseToRupees(r.salesPaise - r.costPaise).toFixed(2),
        ])
      );
    } else if (tab === 'product') {
      exportToCsv(
        'voicebill-product-sales.csv',
        ['Product', 'Qty Sold', 'Unit', 'Revenue', 'Est Profit'],
        productRows.map((r) => [
          r.name,
          formatQty(r.qty),
          r.unit,
          paiseToRupees(r.revenuePaise).toFixed(2),
          paiseToRupees(r.revenuePaise - r.costPaise).toFixed(2),
        ])
      );
    } else if (tab === 'category') {
      exportToCsv(
        'voicebill-category-sales.csv',
        ['Category', 'Revenue'],
        categoryRows.map((r) => [r.name, paiseToRupees(r.revenuePaise).toFixed(2)])
      );
    } else if (tab === 'payment') {
      exportToCsv(
        'voicebill-payment-sales.csv',
        ['Payment Mode', 'Bills', 'Total'],
        paymentRows.map((r) => [r.mode, r.bills, paiseToRupees(r.totalPaise).toFixed(2)])
      );
    } else if (tab === 'stock') {
      exportToCsv(
        'voicebill-stock-report.csv',
        ['Code', 'Product', 'Stock', 'Min Stock', 'Unit'],
        products.map((p) => [p.code, p.name, formatQty(p.stock), formatQty(p.minStock), p.unit])
      );
    } else if (tab === 'wastage') {
      exportToCsv(
        'voicebill-wastage-report.csv',
        ['Date', 'Product', 'Type', 'Qty', 'Unit', 'Reason'],
        wastageRows.map((w) => [w.createdAt.slice(0, 10), w.productName, w.type, Math.abs(w.quantityDelta), w.unit, w.reason])
      );
    } else {
      exportToCsv(
        'voicebill-expenses-report.csv',
        ['Date', 'Title', 'Category', 'Payment', 'Amount'],
        expenseRows.map((e) => [e.date, e.title, e.category, e.paymentMethod, paiseToRupees(e.amountPaise).toFixed(2)])
      );
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports"
        subtitle="Sales, profit, stock, wastage and expense analytics"
        actions={
          <Button variant="outline" onClick={handleExportCsv}>
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        }
      />

      {/* Tabs + Date Range */}
      <Card className="p-3.5 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'min-h-[40px] px-3.5 rounded-lg text-[14px] font-medium border transition-colors',
                tab === t.id
                  ? 'bg-[#15803D] text-white border-[#15803D]'
                  : 'bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#F8FAFC]'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[14px] text-[#64748B]">From:</span>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-auto"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[14px] text-[#64748B]">To:</span>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-auto"
            />
          </div>
          {(fromDate || toDate) && (
            <Button size="sm" variant="ghost" onClick={() => { setFromDate(''); setToDate(''); }}>
              Clear dates
            </Button>
          )}
        </div>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card className="p-4">
          <div className="text-[14px] text-[#64748B]">Total Completed Sales</div>
          <div className="text-[26px] font-bold text-[#111827] tabular-nums mt-1">
            {formatINR(totalSalesPaise, { symbol: sym })}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[14px] text-[#64748B]">Est. Gross Profit</div>
          <div className="text-[26px] font-bold text-[#15803D] tabular-nums mt-1">
            {formatINR(grossProfitPaise, { symbol: sym })}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[14px] text-[#64748B]">Operating Expenses</div>
          <div className="text-[26px] font-bold text-[#DC2626] tabular-nums mt-1">
            {formatINR(totalExpensePaise, { symbol: sym })}
          </div>
        </Card>
      </div>

      {/* Report Body */}
      {(tab === 'daily' || tab === 'profit') && (
        <div className="space-y-4">
          <Card className="p-4">
            <h2 className="text-[18px] font-semibold mb-3">
              {tab === 'profit' ? 'Daily Gross Profit' : 'Daily Sales Trend'}
            </h2>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[...dailyRows].reverse().map((r) => ({
                    day: r.date.slice(5),
                    amount: Math.round((tab === 'profit' ? r.salesPaise - r.costPaise : r.salesPaise) / 100),
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 13, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 13, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v: unknown) => `${sym}${Number(v).toLocaleString('en-IN')}`} />
                  <Bar dataKey="amount" fill="#15803D" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Bills</th>
                    <th className="py-3 px-4 text-right">Sales</th>
                    <th className="py-3 px-4 text-right">Est. Cost</th>
                    <th className="py-3 px-4 text-right">Est. Gross Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
                  {dailyRows.map((r) => (
                    <tr key={r.date}>
                      <td className="py-3 px-4 font-medium tabular-nums">{formatDate(r.date)}</td>
                      <td className="py-3 px-4 text-right tabular-nums">{r.bills}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-medium">
                        {formatINR(r.salesPaise, { symbol: sym })}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-[#64748B]">
                        {formatINR(r.costPaise, { symbol: sym })}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#15803D]">
                        {formatINR(r.salesPaise - r.costPaise, { symbol: sym })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'product' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4 text-right">Qty Sold</th>
                  <th className="py-3 px-4 text-right">Revenue</th>
                  <th className="py-3 px-4 text-right">Est. Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
                {productRows.map((r) => (
                  <tr key={r.name}>
                    <td className="py-2.5 px-4 font-medium">{r.name}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums">
                      {formatQty(r.qty)} {r.unit}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-semibold">
                      {formatINR(r.revenuePaise, { symbol: sym })}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-[#15803D] font-medium">
                      {formatINR(r.revenuePaise - r.costPaise, { symbol: sym })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'category' && (
        <Card className="overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Units Sold</th>
                <th className="py-3 px-4 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
              {categoryRows.map((r) => (
                <tr key={r.name}>
                  <td className="py-3 px-4 font-medium">{r.name}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{formatQty(r.qty)}</td>
                  <td className="py-3 px-4 text-right tabular-nums font-semibold">
                    {formatINR(r.revenuePaise, { symbol: sym })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'payment' && (
        <Card className="overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                <th className="py-3 px-4">Payment Mode</th>
                <th className="py-3 px-4 text-right">Bills</th>
                <th className="py-3 px-4 text-right">Total Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
              {paymentRows.map((r) => (
                <tr key={r.mode}>
                  <td className="py-3 px-4 font-semibold">{r.mode}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{r.bills}</td>
                  <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#15803D]">
                    {formatINR(r.totalPaise, { symbol: sym })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'stock' && (
        <Card className="overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4 text-right">Available</th>
                <th className="py-3 px-4 text-right">Min Stock</th>
                <th className="py-3 px-4 text-right">Stock Value (Cost)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 px-4 text-[#64748B] tabular-nums">{p.code}</td>
                  <td className="py-2.5 px-4 font-medium">{p.name}</td>
                  <td className="py-2.5 px-4 text-right tabular-nums font-semibold">
                    {formatQty(p.stock)} {p.unit}
                  </td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-[#64748B]">
                    {formatQty(p.minStock)} {p.unit}
                  </td>
                  <td className="py-2.5 px-4 text-right tabular-nums">
                    {formatINR(Math.round(p.purchasePricePaise * p.stock), { symbol: sym })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'wastage' && (
        <Card className="overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-right">Quantity</th>
                <th className="py-3 px-4">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
              {wastageRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#64748B]">
                    No wastage or damage entries in this date range.
                  </td>
                </tr>
              ) : (
                wastageRows.map((w) => (
                  <tr key={w.id}>
                    <td className="py-2.5 px-4 tabular-nums">{formatDate(w.createdAt)}</td>
                    <td className="py-2.5 px-4 font-medium">{w.productName}</td>
                    <td className="py-2.5 px-4 uppercase text-[13px] text-[#DC2626] font-medium">
                      {w.type}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-semibold">
                      {formatQty(Math.abs(w.quantityDelta))} {w.unit}
                    </td>
                    <td className="py-2.5 px-4 text-[#475569]">{w.reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'expenses' && (
        <Card className="overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[14px] font-medium text-[#64748B]">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Expense</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
              {expenseRows.map((e) => (
                <tr key={e.id}>
                  <td className="py-2.5 px-4 tabular-nums">{formatDate(e.date)}</td>
                  <td className="py-2.5 px-4 font-medium">{e.title}</td>
                  <td className="py-2.5 px-4 capitalize text-[#64748B]">{e.category.replace('_', ' ')}</td>
                  <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-[#DC2626]">
                    {formatINR(e.amountPaise, { symbol: sym })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
