import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  Receipt,
  TrendingUp,
  ShoppingBag,
  AlertTriangle,
  ArrowRight,
  Mic,
} from 'lucide-react';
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
import { Badge, Button, Card, PageHeader } from '../components/ui';
import { formatINR, formatQty } from '../utils/money';
import { formatShortDate, formatTime, isSameDay } from '../utils/date';

export function DashboardPage() {
  const invoices = useAppStore((s) => s.invoices);
  const products = useAppStore((s) => s.products);
  const settings = useAppStore((s) => s.settings);
  const sym = settings.currencySymbol || '₹';

  const stats = useMemo(() => {
    const nowIso = new Date().toISOString();
    const completed = invoices.filter((i) => i.status === 'completed');
    const todayInvoices = completed.filter((i) => isSameDay(i.createdAt, nowIso));

    const todaySalesPaise = todayInvoices.reduce((acc, i) => acc + i.grandTotalPaise, 0);
    const todayCostPaise = todayInvoices.reduce(
      (acc, inv) =>
        acc + inv.items.reduce((sum, item) => sum + Math.round(item.purchasePricePaise * item.quantity), 0),
      0
    );
    const todayProfitPaise = Math.max(0, todaySalesPaise - todayCostPaise);
    const avgBillPaise =
      todayInvoices.length > 0 ? Math.round(todaySalesPaise / todayInvoices.length) : 0;

    // 7-day chart
    const dailyData: Array<{ day: string; sales: number }> = [];
    for (let d = 6; d >= 0; d--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - d);
      const iso = dt.toISOString();
      const total = completed
        .filter((i) => isSameDay(i.createdAt, iso))
        .reduce((acc, i) => acc + i.grandTotalPaise, 0);
      dailyData.push({
        day: d === 0 ? 'Today' : formatShortDate(iso),
        sales: Math.round(total / 100),
      });
    }

    // Top selling products
    const prodTotals = new Map<string, { name: string; malayalamName: string; qty: number; unit: string; revenuePaise: number }>();
    for (const inv of completed) {
      for (const item of inv.items) {
        const existing = prodTotals.get(item.productId) ?? {
          name: item.productName,
          malayalamName: item.malayalamName,
          qty: 0,
          unit: item.unit,
          revenuePaise: 0,
        };
        existing.qty += item.quantity;
        existing.revenuePaise += item.lineTotalPaise;
        prodTotals.set(item.productId, existing);
      }
    }
    const topProducts = Array.from(prodTotals.values())
      .sort((a, b) => b.revenuePaise - a.revenuePaise)
      .slice(0, 6);

    const lowStock = products
      .filter((p) => p.isActive && p.stock <= p.minStock)
      .sort((a, b) => a.stock - b.stock);

    return {
      todaySalesPaise,
      todayBillsCount: todayInvoices.length,
      todayProfitPaise,
      avgBillPaise,
      dailyData,
      topProducts,
      lowStock,
      recentInvoices: invoices.slice(0, 6),
    };
  }, [invoices, products]);

  const kpis = [
    {
      label: "Today's Sales",
      value: formatINR(stats.todaySalesPaise, { symbol: sym }),
      icon: <IndianRupee className="w-5 h-5 text-[#15803D]" />,
      bg: 'bg-[#DCFCE7]',
    },
    {
      label: "Today's Bills",
      value: String(stats.todayBillsCount),
      icon: <Receipt className="w-5 h-5 text-[#0284C7]" />,
      bg: 'bg-[#E0F2FE]',
    },
    {
      label: 'Est. Gross Profit',
      value: formatINR(stats.todayProfitPaise, { symbol: sym }),
      icon: <TrendingUp className="w-5 h-5 text-[#15803D]" />,
      bg: 'bg-[#DCFCE7]',
    },
    {
      label: 'Avg Bill Value',
      value: formatINR(stats.avgBillPaise, { symbol: sym }),
      icon: <ShoppingBag className="w-5 h-5 text-[#D97706]" />,
      bg: 'bg-[#FEF3C7]',
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        subtitle="Daily shop overview and live demo sales metrics"
        actions={
          <Link to="/">
            <Button variant="primary">
              <Mic className="w-4 h-4" />
              New Voice Bill
            </Button>
          </Link>
        }
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[14px] text-[#64748B] font-medium">{kpi.label}</div>
              <div className="text-[28px] font-bold text-[#111827] tabular-nums mt-1 leading-tight">
                {kpi.value}
              </div>
            </div>
            <div className={`w-11 h-11 rounded-lg ${kpi.bg} flex items-center justify-center shrink-0`}>
              {kpi.icon}
            </div>
          </Card>
        ))}
      </div>

      {/* Chart + Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[18px] font-semibold text-[#111827]">Sales — Last 7 Days</h2>
            <span className="text-[13px] text-[#64748B]">Completed bills ({sym})</span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.dailyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 13, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 13, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value: unknown) => [`${sym}${Number(value).toLocaleString('en-IN')}`, 'Sales']}
                  contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 14 }}
                />
                <Bar dataKey="sales" fill="#15803D" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[18px] font-semibold text-[#111827] flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#D97706]" />
              Low Stock
            </h2>
            <Link to="/inventory" className="text-[14px] font-medium text-[#15803D] hover:underline">
              Manage
            </Link>
          </div>
          {stats.lowStock.length === 0 ? (
            <p className="text-[15px] text-[#64748B] py-6">All products are sufficiently stocked.</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0] flex-1">
              {stats.lowStock.slice(0, 6).map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[15px] font-medium text-[#111827] truncate">{p.name}</div>
                    <div className="text-[13px] text-[#64748B]">{p.malayalamName}</div>
                  </div>
                  <Badge variant={p.stock <= 0 ? 'danger' : 'warning'} className="tabular-nums">
                    {formatQty(p.stock)} / {formatQty(p.minStock)} {p.unit}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Transactions + Top Selling */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[18px] font-semibold text-[#111827]">Recent Transactions</h2>
            <Link
              to="/sales"
              className="inline-flex items-center gap-1 text-[14px] font-medium text-[#15803D] hover:underline"
            >
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[13px] font-medium text-[#64748B]">
                  <th className="py-2 pr-3">Invoice</th>
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Payment</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[15px]">
                {stats.recentInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-2.5 pr-3 font-medium text-[#111827] tabular-nums whitespace-nowrap">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-2.5 pr-3 text-[#64748B] whitespace-nowrap">
                      {formatShortDate(inv.createdAt)}, {formatTime(inv.createdAt)}
                    </td>
                    <td className="py-2.5 pr-3 uppercase text-[13px] font-medium text-[#334155]">
                      {inv.paymentMethod}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge variant={inv.status === 'completed' ? 'success' : 'danger'}>
                        {inv.status}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-right font-semibold tabular-nums text-[#111827]">
                      {formatINR(inv.grandTotalPaise, { symbol: sym })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="text-[18px] font-semibold text-[#111827] mb-3">Top-Selling Products</h2>
          <div className="divide-y divide-[#E2E8F0]">
            {stats.topProducts.map((item) => (
              <div key={item.name} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[15px] font-medium text-[#111827] truncate">{item.name}</div>
                  <div className="text-[13px] text-[#64748B] tabular-nums">
                    {formatQty(item.qty)} {item.unit} sold
                  </div>
                </div>
                <div className="text-[15px] font-semibold text-[#111827] tabular-nums">
                  {formatINR(item.revenuePaise, { symbol: sym })}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
