import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Mic,
  Receipt,
  PauseCircle,
  Package,
  Tags,
  Boxes,
  ShoppingBag,
  IndianRupee,
  Wallet,
  BarChart3,
  Users,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { cn } from '../utils/cn';
import { ToastContainer } from '../components/ui/ToastContainer';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const heldCount = useAppStore((s) => s.heldBills.length);
  const lowStockCount = useAppStore(
    (s) => s.products.filter((p) => p.isActive && p.stock <= p.minStock).length
  );
  const shopName = useAppStore((s) => s.settings.shopName);
  const activeCashier = useAppStore((s) => {
    const id = s.settings.activeCashierId;
    return s.staff.find((m) => m.id === id)?.name ?? 'Cashier';
  });

  const navItems: NavItem[] = [
    { to: '/', label: 'New Bill (POS)', icon: Mic },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/sales', label: 'Sales History', icon: Receipt },
    { to: '/held-bills', label: 'Held Bills', icon: PauseCircle, badge: heldCount > 0 ? heldCount : undefined },
    { to: '/products', label: 'Products', icon: Package },
    { to: '/categories', label: 'Categories', icon: Tags },
    { to: '/inventory', label: 'Inventory', icon: Boxes, badge: lowStockCount > 0 ? lowStockCount : undefined },
    { to: '/purchases', label: 'Purchases', icon: ShoppingBag },
    { to: '/prices', label: 'Price Management', icon: IndianRupee },
    { to: '/expenses', label: 'Expenses', icon: Wallet },
    { to: '/reports', label: 'Reports', icon: BarChart3 },
    { to: '/staff', label: 'Staff', icon: Users },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const isPosPage = location.pathname === '/';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  const renderLinks = (isMobile = false) => (
    <nav className="flex-1 overflow-y-auto pos-scroll px-2 py-3 space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={() => isMobile && setMobileOpen(false)}
            title={collapsed && !isMobile ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-[15px] font-medium transition-colors',
                isActive
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#111827]',
                collapsed && !isMobile && 'justify-center px-2'
              )
            }
          >
            <Icon className="w-5 h-5 shrink-0" />
            {(!collapsed || isMobile) && (
              <>
                <span className="flex-1 truncate">{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={cn(
                      'inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full text-[12px] font-semibold tabular-nums',
                      item.to === '/inventory'
                        ? 'bg-[#FEF3C7] text-[#92400E]'
                        : 'bg-[#15803D] text-white'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#111827]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col bg-white border-r border-[#E2E8F0] shrink-0 transition-all duration-150 sticky top-0 h-screen no-print',
          collapsed ? 'w-[72px]' : 'w-[248px]'
        )}
      >
        <div className="h-16 flex items-center justify-between px-3 border-b border-[#E2E8F0]">
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#15803D] text-white flex items-center justify-center shrink-0">
                <Mic className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[16px] font-semibold text-[#111827] truncate leading-tight">
                  VoiceBill AI
                </div>
                <div className="text-[12px] text-[#64748B] truncate leading-tight">
                  {shopName}
                </div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111827] mx-auto"
          >
            {collapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
          </button>
        </div>

        {renderLinks(false)}

        <div className="border-t border-[#E2E8F0] p-3">
          {!collapsed ? (
            <div className="space-y-1">
              <div className="text-[13px] font-medium text-[#111827] truncate">{activeCashier}</div>
              <div className="flex items-center justify-between text-[12px] text-[#64748B]">
                <span>Demo Mode (Local)</span>
                {lowStockCount > 0 && (
                  <NavLink
                    to="/inventory"
                    className="inline-flex items-center gap-1 text-[#B45309] font-medium hover:underline"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {lowStockCount} low
                  </NavLink>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center text-[11px] font-medium text-[#64748B]">POS</div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-[272px] max-w-[85vw] bg-white h-full flex flex-col border-r border-[#E2E8F0]">
            <div className="h-16 flex items-center justify-between px-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#15803D] text-white flex items-center justify-center shrink-0">
                  <Mic className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[16px] font-semibold truncate">VoiceBill AI</div>
                  <div className="text-[12px] text-[#64748B] truncate">{shopName}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderLinks(true)}
            <div className="border-t border-[#E2E8F0] p-4 text-[13px] text-[#64748B]">
              Cashier: <span className="font-medium text-[#111827]">{activeCashier}</span>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className={cn('flex-1 flex flex-col min-w-0', isPosPage && 'lg:h-screen lg:overflow-hidden')}>
        {/* Top Mobile/Tablet Bar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-white border-b border-[#E2E8F0] px-3 flex items-center justify-between no-print">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#111827] hover:bg-[#F1F5F9]"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#15803D]" />
            <span className="text-[16px] font-semibold truncate">{shopName}</span>
          </div>
          <NavLink
            to="/held-bills"
            className="min-h-[44px] px-2.5 flex items-center gap-1 rounded-lg text-[14px] font-medium text-[#334155] hover:bg-[#F1F5F9]"
          >
            <PauseCircle className="w-4 h-4" />
            <span className="tabular-nums">{heldCount}</span>
          </NavLink>
        </header>

        <main
          className={cn(
            'flex-1 min-w-0',
            isPosPage ? 'p-3 lg:p-3.5 lg:flex-1 lg:min-h-0 lg:overflow-hidden' : 'p-4 md:p-6 max-w-[1440px] w-full mx-auto'
          )}
        >
          <Outlet />
        </main>
      </div>

      <ToastContainer />
    </div>
  );
}
