import type {
  Category,
  Expense,
  HeldBill,
  Invoice,
  Product,
  Purchase,
  ShopSettings,
  StaffMember,
  StockMovement,
} from '../../types';
import {
  SEED_CATEGORIES,
  SEED_EXPENSES,
  SEED_HELD_BILLS,
  SEED_INVOICES,
  SEED_PRODUCTS,
  SEED_PURCHASES,
  SEED_SETTINGS,
  SEED_STAFF,
  SEED_STOCK_MOVEMENTS,
} from '../../data/seed';

export interface AppDatabaseState {
  categories: Category[];
  products: Product[];
  invoices: Invoice[];
  heldBills: HeldBill[];
  stockMovements: StockMovement[];
  purchases: Purchase[];
  expenses: Expense[];
  staff: StaffMember[];
  settings: ShopSettings;
}

const STORAGE_KEY = 'voicebill_pos_demo_v2';

export function getSeedDatabaseState(): AppDatabaseState {
  return {
    categories: SEED_CATEGORIES,
    products: SEED_PRODUCTS.map((p) => ({
      ...p,
      imageUrl: p.imageUrl ?? `/products/${p.id}.png`,
    })),
    invoices: SEED_INVOICES,
    heldBills: SEED_HELD_BILLS,
    stockMovements: SEED_STOCK_MOVEMENTS,
    purchases: SEED_PURCHASES,
    expenses: SEED_EXPENSES,
    staff: SEED_STAFF,
    settings: SEED_SETTINGS,
  };
}

/**
 * DataRepository interface — enables drop-in replacement with
 * Supabase repositories after frontend approval.
 */
export interface DataRepository {
  loadAll(): AppDatabaseState;
  saveAll(state: AppDatabaseState): void;
  resetDemoData(): AppDatabaseState;
}

export const localStorageRepository: DataRepository = {
  loadAll(): AppDatabaseState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = getSeedDatabaseState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw) as Partial<AppDatabaseState>;
      const seed = getSeedDatabaseState();
      return {
        categories: Array.isArray(parsed.categories) && parsed.categories.length > 0 ? parsed.categories : seed.categories,
        products: Array.isArray(parsed.products) && parsed.products.length > 0 ? parsed.products : seed.products,
        invoices: Array.isArray(parsed.invoices) ? parsed.invoices : seed.invoices,
        heldBills: Array.isArray(parsed.heldBills) ? parsed.heldBills : seed.heldBills,
        stockMovements: Array.isArray(parsed.stockMovements) ? parsed.stockMovements : seed.stockMovements,
        purchases: Array.isArray(parsed.purchases) ? parsed.purchases : seed.purchases,
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : seed.expenses,
        staff: Array.isArray(parsed.staff) && parsed.staff.length > 0 ? parsed.staff : seed.staff,
        settings: parsed.settings ? { ...seed.settings, ...parsed.settings } : seed.settings,
      };
    } catch {
      return getSeedDatabaseState();
    }
  },

  saveAll(state: AppDatabaseState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  },

  resetDemoData(): AppDatabaseState {
    const seed = getSeedDatabaseState();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    } catch {
      // Ignore
    }
    return seed;
  },
};
