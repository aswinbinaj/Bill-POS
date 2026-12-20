export type ProductUnit = 'kg' | 'g' | 'pcs' | 'dozen' | 'bunch' | 'pack';

export type PaymentMethod = 'cash' | 'upi' | 'card' | 'split';

export type InvoiceStatus = 'completed' | 'cancelled';

export type VoiceLanguage = 'en-IN' | 'ml-IN';

export type ReceiptSize = '58mm' | '80mm';

export type StaffRole = 'owner' | 'manager' | 'cashier';

export interface Category {
  id: string;
  name: string;
  malayalamName: string;
  description: string;
  isActive: boolean;
  sortOrder: number;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  malayalamName: string;
  aliases: string[];
  categoryId: string;
  purchasePricePaise: number;
  sellingPricePaise: number;
  stock: number; // In product's base unit (kg, pcs, dozen, etc.)
  openingStock: number;
  minStock: number;
  unit: ProductUnit;
  imageUrl?: string;
  isActive: boolean;
  isFrequent?: boolean;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  productCode: string;
  productName: string;
  malayalamName: string;
  unit: ProductUnit;
  imageUrl?: string;
  quantity: number; // Up to 3 decimal places for kg
  unitPricePaise: number;
  purchasePricePaise: number;
  lineTotalPaise: number;
  addedVia: 'voice' | 'manual';
}

export interface SplitPaymentBreakdown {
  cashPaise: number;
  upiPaise: number;
  cardPaise: number;
}

export interface InvoiceItem {
  productId: string;
  productCode: string;
  productName: string;
  malayalamName: string;
  unit: ProductUnit;
  quantity: number;
  unitPricePaise: number; // Snapshot of historical selling price
  purchasePricePaise: number; // Snapshot of historical cost price
  lineTotalPaise: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  cashierId: string;
  cashierName: string;
  customerName?: string;
  customerPhone?: string;
  items: InvoiceItem[];
  subtotalPaise: number;
  discountType: 'flat' | 'percent';
  discountValue: number;
  discountPaise: number;
  taxRatePercent: number;
  taxPaise: number;
  roundOffPaise: number;
  grandTotalPaise: number;
  paymentMethod: PaymentMethod;
  splitPayment?: SplitPaymentBreakdown;
  amountReceivedPaise: number;
  balancePaise: number;
  status: InvoiceStatus;
  cancelledAt?: string;
  cancelReason?: string;
  note?: string;
}

export interface HeldBill {
  id: string;
  label: string;
  heldAt: string;
  cashierName: string;
  customerName?: string;
  customerPhone?: string;
  items: CartItem[];
  discountType: 'flat' | 'percent';
  discountValue: number;
  totalPaise: number;
}

export type StockMovementType =
  | 'opening'
  | 'purchase'
  | 'sale'
  | 'sale_cancel'
  | 'damaged'
  | 'wastage'
  | 'adjustment';

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: StockMovementType;
  quantityDelta: number; // Positive for additions, negative for deductions
  previousStock: number;
  newStock: number;
  unit: ProductUnit;
  referenceId?: string;
  reason: string;
  createdAt: string;
  createdBy: string;
}

export interface PurchaseItem {
  productId: string;
  productName: string;
  unit: ProductUnit;
  quantity: number;
  unitCostPaise: number;
  lineTotalPaise: number;
}

export interface Purchase {
  id: string;
  purchaseNumber: string;
  supplierName: string;
  supplierPhone?: string;
  date: string;
  items: PurchaseItem[];
  totalPaise: number;
  paymentStatus: 'paid' | 'pending';
  note?: string;
  createdAt: string;
}

export type ExpenseCategory =
  | 'transport'
  | 'electricity'
  | 'rent'
  | 'packaging'
  | 'staff_tea'
  | 'maintenance'
  | 'salary'
  | 'other';

export interface Expense {
  id: string;
  date: string;
  category: ExpenseCategory;
  title: string;
  amountPaise: number;
  paymentMethod: 'cash' | 'upi' | 'card';
  note?: string;
  createdBy: string;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRole;
  phone: string;
  email?: string;
  pinCode: string; // Demo only
  isActive: boolean;
  joinedAt: string;
}

export interface ShopSettings {
  shopName: string;
  shopMalayalamName: string;
  address: string;
  phone: string;
  gstNumber?: string;
  currencySymbol: string;
  receiptSize: ReceiptSize;
  invoicePrefix: string;
  nextInvoiceSequence: number;
  defaultVoiceLanguage: VoiceLanguage;
  lowStockAlertsEnabled: boolean;
  taxEnabled: boolean;
  taxLabel: string;
  taxRatePercent: number;
  roundOffEnabled: boolean;
  activeCashierId: string;
  receiptFooterMessage: string;
  confirmBeforePrint: boolean;
}

export type VoiceStatus =
  | 'ready'
  | 'listening'
  | 'processing'
  | 'added'
  | 'unrecognised'
  | 'service_unavailable'
  | 'permission_denied'
  | 'unsupported';

export type ParsedCommandAction =
  | {
      kind: 'add';
      product: Product;
      quantity: number;
      unit: ProductUnit;
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'set_qty';
      product: Product;
      quantity: number;
      unit: ProductUnit;
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'remove';
      product: Product;
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'clear_bill';
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'discount';
      discountType: 'flat' | 'percent';
      value: number;
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'clear_discount';
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'hold_bill';
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'checkout';
      autoPrint?: boolean;
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'set_payment_method';
      method: PaymentMethod;
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'set_amount_received';
      amountRupees: number;
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'set_customer_name';
      name: string;
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'confirm';
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'cancel';
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'print_receipt';
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'set_receipt_size';
      size: ReceiptSize;
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'new_bill';
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'switch_language';
      language: VoiceLanguage;
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'stop_listening';
      rawText: string;
      confidence: number;
    };

export interface ParseResult {
  rawTranscript: string;
  actions: ParsedCommandAction[];
  unrecognisedSegments: string[];
  ambiguousNotes: string[];
  requiresConfirmation: boolean;
  summary: string;
}
