import { create } from 'zustand';
import type { CartItem, HeldBill, Product, VoiceLanguage } from '../types';
import { calculateLineTotalPaise, roundQty } from '../utils/money';

interface PosStore {
  cart: CartItem[];
  discountType: 'flat' | 'percent';
  discountValue: number;
  customerName: string;
  customerPhone: string;
  voiceLanguage: VoiceLanguage;
  lastHighlightedProductId: string | null;
  checkoutOpen: boolean;

  addToCart: (product: Product, quantity?: number, via?: 'voice' | 'manual') => void;
  setCartItemQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  setDiscount: (type: 'flat' | 'percent', value: number) => void;
  setCustomer: (name: string, phone: string) => void;
  setVoiceLanguage: (lang: VoiceLanguage) => void;
  setCheckoutOpen: (open: boolean) => void;
  clearCart: () => void;
  resumeHeldBill: (held: HeldBill) => void;
  clearHighlight: () => void;
}

export const usePosStore = create<PosStore>((set) => ({
  cart: [],
  discountType: 'flat',
  discountValue: 0,
  customerName: '',
  customerPhone: '',
  voiceLanguage: 'en-IN',
  lastHighlightedProductId: null,
  checkoutOpen: false,

  addToCart: (product, quantity = 1, via = 'manual') => {
    const qtyToAdd = roundQty(Math.max(0.01, quantity));
    set((state) => {
      const existing = state.cart.find((item) => item.productId === product.id);
      if (existing) {
        const nextQty = roundQty(existing.quantity + qtyToAdd);
        return {
          lastHighlightedProductId: product.id,
          cart: state.cart.map((item) =>
            item.productId === product.id
              ? {
                  ...item,
                  quantity: nextQty,
                  unitPricePaise: product.sellingPricePaise,
                  lineTotalPaise: calculateLineTotalPaise(product.sellingPricePaise, nextQty),
                  addedVia: via,
                }
              : item
          ),
        };
      }

      const newItem: CartItem = {
        productId: product.id,
        productCode: product.code,
        productName: product.name,
        malayalamName: product.malayalamName,
        unit: product.unit,
        imageUrl: product.imageUrl ?? `/products/${product.id}.png`,
        quantity: qtyToAdd,
        unitPricePaise: product.sellingPricePaise,
        purchasePricePaise: product.purchasePricePaise,
        lineTotalPaise: calculateLineTotalPaise(product.sellingPricePaise, qtyToAdd),
        addedVia: via,
      };

      return {
        lastHighlightedProductId: product.id,
        cart: [...state.cart, newItem],
      };
    });
  },

  setCartItemQuantity: (productId, quantity) => {
    const nextQty = roundQty(quantity);
    if (nextQty <= 0) {
      set((state) => ({
        cart: state.cart.filter((item) => item.productId !== productId),
      }));
      return;
    }
    set((state) => ({
      lastHighlightedProductId: productId,
      cart: state.cart.map((item) =>
        item.productId === productId
          ? {
              ...item,
              quantity: nextQty,
              lineTotalPaise: calculateLineTotalPaise(item.unitPricePaise, nextQty),
            }
          : item
      ),
    }));
  },

  removeFromCart: (productId) => {
    set((state) => ({
      cart: state.cart.filter((item) => item.productId !== productId),
    }));
  },

  setDiscount: (type, value) => {
    set({ discountType: type, discountValue: Math.max(0, value) });
  },

  setCustomer: (customerName, customerPhone) => {
    set({ customerName, customerPhone });
  },

  setVoiceLanguage: (voiceLanguage) => {
    set({ voiceLanguage });
  },

  setCheckoutOpen: (checkoutOpen) => {
    set({ checkoutOpen });
  },

  clearCart: () => {
    set({
      cart: [],
      discountType: 'flat',
      discountValue: 0,
      customerName: '',
      customerPhone: '',
      lastHighlightedProductId: null,
    });
  },

  resumeHeldBill: (held) => {
    set({
      cart: held.items.map((item) => ({ ...item })),
      discountType: held.discountType,
      discountValue: held.discountValue,
      customerName: held.customerName ?? '',
      customerPhone: held.customerPhone ?? '',
      lastHighlightedProductId: null,
    });
  },

  clearHighlight: () => set({ lastHighlightedProductId: null }),
}));
