import { create } from 'zustand';
import type {
  CartItem,
  Category,
  Expense,
  HeldBill,
  Invoice,
  PaymentMethod,
  Product,
  Purchase,
  ShopSettings,
  SplitPaymentBreakdown,
  StaffMember,
  StockMovement,
  StockMovementType,
} from '../types';
import { localStorageRepository, type AppDatabaseState } from '../services/repositories/localStorageRepo';
import { calculateBillTotals, roundQty } from '../utils/money';
import { generateId } from '../utils/id';

interface CompleteSaleInput {
  items: CartItem[];
  discountType: 'flat' | 'percent';
  discountValue: number;
  paymentMethod: PaymentMethod;
  splitPayment?: SplitPaymentBreakdown;
  amountReceivedPaise: number;
  customerName?: string;
  customerPhone?: string;
  note?: string;
}

interface AppStore extends AppDatabaseState {
  // Product CRUD
  addProduct: (input: Omit<Product, 'id' | 'updatedAt' | 'openingStock'> & { openingStock?: number }) => Product;
  updateProduct: (id: string, patch: Partial<Omit<Product, 'id'>>) => void;
  toggleProductActive: (id: string) => void;
  bulkUpdateSellingPrices: (updates: Array<{ productId: string; newSellingPricePaise: number }>) => number;

  // Category CRUD
  addCategory: (input: Omit<Category, 'id'>) => void;
  updateCategory: (id: string, patch: Partial<Omit<Category, 'id'>>) => void;
  toggleCategoryActive: (id: string) => void;

  // Sales / Invoices
  completeSale: (input: CompleteSaleInput) => Invoice;
  cancelInvoice: (invoiceId: string, reason: string) => void;

  // Held Bills
  holdBill: (bill: Omit<HeldBill, 'id' | 'heldAt'>) => HeldBill;
  deleteHeldBill: (id: string) => void;

  // Inventory
  adjustStock: (input: {
    productId: string;
    type: StockMovementType;
    quantityDelta: number; // positive adds stock, negative removes stock
    reason: string;
  }) => void;

  // Purchases
  addPurchase: (input: Omit<Purchase, 'id' | 'purchaseNumber' | 'createdAt'>) => Purchase;
  markPurchasePaid: (id: string) => void;

  // Expenses
  addExpense: (input: Omit<Expense, 'id' | 'createdAt'>) => void;
  deleteExpense: (id: string) => void;

  // Staff
  addStaff: (input: Omit<StaffMember, 'id'>) => void;
  updateStaff: (id: string, patch: Partial<Omit<StaffMember, 'id'>>) => void;
  toggleStaffActive: (id: string) => void;

  // Settings
  updateSettings: (patch: Partial<ShopSettings>) => void;
  resetDemoData: () => void;
}

const initialState = localStorageRepository.loadAll();

function persistState(get: () => AppStore) {
  const s = get();
  localStorageRepository.saveAll({
    categories: s.categories,
    products: s.products,
    invoices: s.invoices,
    heldBills: s.heldBills,
    stockMovements: s.stockMovements,
    purchases: s.purchases,
    expenses: s.expenses,
    staff: s.staff,
    settings: s.settings,
  });
}

export const useAppStore = create<AppStore>((set, get) => ({
  ...initialState,

  addProduct: (input) => {
    const product: Product = {
      ...input,
      id: generateId('prod'),
      openingStock: input.openingStock ?? input.stock,
      updatedAt: new Date().toISOString(),
    };
    const mv: StockMovement = {
      id: generateId('mv'),
      productId: product.id,
      productName: product.name,
      type: 'opening',
      quantityDelta: product.stock,
      previousStock: 0,
      newStock: product.stock,
      unit: product.unit,
      reason: 'Opening stock for new product',
      createdAt: product.updatedAt,
      createdBy: get().staff.find((st) => st.id === get().settings.activeCashierId)?.name ?? 'Admin',
    };
    set((state) => ({
      products: [product, ...state.products],
      stockMovements: [mv, ...state.stockMovements],
    }));
    persistState(get);
    return product;
  },

  updateProduct: (id, patch) => {
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
      ),
    }));
    persistState(get);
  },

  toggleProductActive: (id) => {
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, isActive: !p.isActive, updatedAt: new Date().toISOString() } : p
      ),
    }));
    persistState(get);
  },

  bulkUpdateSellingPrices: (updates) => {
    const map = new Map(updates.map((u) => [u.productId, u.newSellingPricePaise]));
    let changed = 0;
    set((state) => ({
      products: state.products.map((p) => {
        const nextPrice = map.get(p.id);
        if (nextPrice !== undefined && nextPrice !== p.sellingPricePaise && nextPrice > 0) {
          changed += 1;
          return { ...p, sellingPricePaise: nextPrice, updatedAt: new Date().toISOString() };
        }
        return p;
      }),
    }));
    if (changed > 0) persistState(get);
    return changed;
  },

  addCategory: (input) => {
    const category: Category = { ...input, id: generateId('cat') };
    set((state) => ({ categories: [...state.categories, category] }));
    persistState(get);
  },

  updateCategory: (id, patch) => {
    set((state) => ({
      categories: state.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
    persistState(get);
  },

  toggleCategoryActive: (id) => {
    set((state) => ({
      categories: state.categories.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c)),
    }));
    persistState(get);
  },

  completeSale: (input) => {
    const state = get();
    const { settings, staff } = state;
    const cashier = staff.find((s) => s.id === settings.activeCashierId) ?? staff[0];
    const totals = calculateBillTotals({
      items: input.items,
      discountType: input.discountType,
      discountValue: input.discountValue,
      taxEnabled: settings.taxEnabled,
      taxRatePercent: settings.taxRatePercent,
      roundOffEnabled: settings.roundOffEnabled,
    });

    const seq = settings.nextInvoiceSequence;
    const invoiceNumber = `${settings.invoicePrefix}-${seq}`;
    const now = new Date().toISOString();

    const invoice: Invoice = {
      id: generateId('inv'),
      invoiceNumber,
      createdAt: now,
      cashierId: cashier?.id ?? 'staff_default',
      cashierName: cashier?.name ?? 'Cashier',
      customerName: input.customerName?.trim() || undefined,
      customerPhone: input.customerPhone?.trim() || undefined,
      items: input.items.map((item) => ({
        productId: item.productId,
        productCode: item.productCode,
        productName: item.productName,
        malayalamName: item.malayalamName,
        unit: item.unit,
        quantity: item.quantity,
        unitPricePaise: item.unitPricePaise,
        purchasePricePaise: item.purchasePricePaise,
        lineTotalPaise: item.lineTotalPaise,
      })),
      subtotalPaise: totals.subtotalPaise,
      discountType: input.discountType,
      discountValue: input.discountValue,
      discountPaise: totals.discountPaise,
      taxRatePercent: settings.taxEnabled ? settings.taxRatePercent : 0,
      taxPaise: totals.taxPaise,
      roundOffPaise: totals.roundOffPaise,
      grandTotalPaise: totals.grandTotalPaise,
      paymentMethod: input.paymentMethod,
      splitPayment: input.splitPayment,
      amountReceivedPaise: input.amountReceivedPaise,
      balancePaise: Math.max(0, input.amountReceivedPaise - totals.grandTotalPaise),
      status: 'completed',
      note: input.note,
    };

    const newMovements: StockMovement[] = [];
    const updatedProducts = state.products.map((p) => {
      const soldQty = input.items
        .filter((i) => i.productId === p.id)
        .reduce((acc, i) => acc + i.quantity, 0);
      if (soldQty <= 0) return p;

      const nextStock = roundQty(Math.max(0, p.stock - soldQty));
      newMovements.push({
        id: generateId('mv'),
        productId: p.id,
        productName: p.name,
        type: 'sale',
        quantityDelta: -roundQty(soldQty),
        previousStock: p.stock,
        newStock: nextStock,
        unit: p.unit,
        referenceId: invoiceNumber,
        reason: `Sold on ${invoiceNumber}`,
        createdAt: now,
        createdBy: cashier?.name ?? 'Cashier',
      });
      return { ...p, stock: nextStock, updatedAt: now };
    });

    set((prev) => ({
      invoices: [invoice, ...prev.invoices],
      products: updatedProducts,
      stockMovements: [...newMovements, ...prev.stockMovements],
      settings: { ...prev.settings, nextInvoiceSequence: seq + 1 },
    }));
    persistState(get);
    return invoice;
  },

  cancelInvoice: (invoiceId, reason) => {
    const state = get();
    const target = state.invoices.find((i) => i.id === invoiceId);
    if (!target || target.status === 'cancelled') return;

    const now = new Date().toISOString();
    const cashier = state.staff.find((s) => s.id === state.settings.activeCashierId)?.name ?? 'Staff';
    const restoreMovements: StockMovement[] = [];

    const updatedProducts = state.products.map((p) => {
      const itemQty = target.items
        .filter((it) => it.productId === p.id)
        .reduce((acc, it) => acc + it.quantity, 0);
      if (itemQty <= 0) return p;
      const nextStock = roundQty(p.stock + itemQty);
      restoreMovements.push({
        id: generateId('mv'),
        productId: p.id,
        productName: p.name,
        type: 'sale_cancel',
        quantityDelta: roundQty(itemQty),
        previousStock: p.stock,
        newStock: nextStock,
        unit: p.unit,
        referenceId: target.invoiceNumber,
        reason: `Restored from cancelled invoice ${target.invoiceNumber}: ${reason}`,
        createdAt: now,
        createdBy: cashier,
      });
      return { ...p, stock: nextStock, updatedAt: now };
    });

    set((prev) => ({
      invoices: prev.invoices.map((inv) =>
        inv.id === invoiceId
          ? { ...inv, status: 'cancelled', cancelledAt: now, cancelReason: reason }
          : inv
      ),
      products: updatedProducts,
      stockMovements: [...restoreMovements, ...prev.stockMovements],
    }));
    persistState(get);
  },

  holdBill: (bill) => {
    const held: HeldBill = {
      ...bill,
      id: generateId('held'),
      heldAt: new Date().toISOString(),
    };
    set((state) => ({ heldBills: [held, ...state.heldBills] }));
    persistState(get);
    return held;
  },

  deleteHeldBill: (id) => {
    set((state) => ({ heldBills: state.heldBills.filter((b) => b.id !== id) }));
    persistState(get);
  },

  adjustStock: ({ productId, type, quantityDelta, reason }) => {
    const state = get();
    const product = state.products.find((p) => p.id === productId);
    if (!product || quantityDelta === 0) return;

    const now = new Date().toISOString();
    const nextStock = roundQty(Math.max(0, product.stock + quantityDelta));
    const user = state.staff.find((s) => s.id === state.settings.activeCashierId)?.name ?? 'Staff';

    const mv: StockMovement = {
      id: generateId('mv'),
      productId: product.id,
      productName: product.name,
      type,
      quantityDelta: roundQty(quantityDelta),
      previousStock: product.stock,
      newStock: nextStock,
      unit: product.unit,
      reason: reason.trim() || `Manual ${type}`,
      createdAt: now,
      createdBy: user,
    };

    set((prev) => ({
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, stock: nextStock, updatedAt: now } : p
      ),
      stockMovements: [mv, ...prev.stockMovements],
    }));
    persistState(get);
  },

  addPurchase: (input) => {
    const state = get();
    const now = new Date().toISOString();
    const num = `PO-${new Date().getFullYear()}-${String(state.purchases.length + 44).padStart(3, '0')}`;
    const purchase: Purchase = {
      ...input,
      id: generateId('pur'),
      purchaseNumber: num,
      createdAt: now,
    };

    const user = state.staff.find((s) => s.id === state.settings.activeCashierId)?.name ?? 'Admin';
    const newMovements: StockMovement[] = [];

    const updatedProducts = state.products.map((p) => {
      const purchasedQty = input.items
        .filter((i) => i.productId === p.id)
        .reduce((acc, i) => acc + i.quantity, 0);
      if (purchasedQty <= 0) return p;

      const lastItem = input.items.find((i) => i.productId === p.id);
      const nextStock = roundQty(p.stock + purchasedQty);
      newMovements.push({
        id: generateId('mv'),
        productId: p.id,
        productName: p.name,
        type: 'purchase',
        quantityDelta: roundQty(purchasedQty),
        previousStock: p.stock,
        newStock: nextStock,
        unit: p.unit,
        referenceId: num,
        reason: `Purchase from ${input.supplierName}`,
        createdAt: now,
        createdBy: user,
      });
      return {
        ...p,
        stock: nextStock,
        purchasePricePaise: lastItem ? lastItem.unitCostPaise : p.purchasePricePaise,
        updatedAt: now,
      };
    });

    set((prev) => ({
      purchases: [purchase, ...prev.purchases],
      products: updatedProducts,
      stockMovements: [...newMovements, ...prev.stockMovements],
    }));
    persistState(get);
    return purchase;
  },

  markPurchasePaid: (id) => {
    set((state) => ({
      purchases: state.purchases.map((p) => (p.id === id ? { ...p, paymentStatus: 'paid' } : p)),
    }));
    persistState(get);
  },

  addExpense: (input) => {
    const expense: Expense = {
      ...input,
      id: generateId('exp'),
      createdAt: new Date().toISOString(),
    };
    set((state) => ({ expenses: [expense, ...state.expenses] }));
    persistState(get);
  },

  deleteExpense: (id) => {
    set((state) => ({ expenses: state.expenses.filter((e) => e.id !== id) }));
    persistState(get);
  },

  addStaff: (input) => {
    const member: StaffMember = { ...input, id: generateId('staff') };
    set((state) => ({ staff: [...state.staff, member] }));
    persistState(get);
  },

  updateStaff: (id, patch) => {
    set((state) => ({
      staff: state.staff.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
    persistState(get);
  },

  toggleStaffActive: (id) => {
    set((state) => ({
      staff: state.staff.map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s)),
    }));
    persistState(get);
  },

  updateSettings: (patch) => {
    set((state) => ({ settings: { ...state.settings, ...patch } }));
    persistState(get);
  },

  resetDemoData: () => {
    const fresh = localStorageRepository.resetDemoData();
    set({ ...fresh });
  },
}));
