import type { ProductUnit } from '../types';

export const UNIT_LABELS: Record<ProductUnit, string> = {
  kg: 'kg',
  g: 'g',
  pcs: 'pcs',
  dozen: 'dozen',
  bunch: 'bunch',
  pack: 'pack',
};

export function getUnitStep(unit: ProductUnit): number {
  if (unit === 'kg') return 0.25;
  if (unit === 'g') return 100;
  return 1;
}

export function getQuickQuantities(unit: ProductUnit): Array<{ label: string; value: number }> {
  if (unit === 'kg') {
    return [
      { label: '250g', value: 0.25 },
      { label: '500g', value: 0.5 },
      { label: '1 kg', value: 1 },
      { label: '2 kg', value: 2 },
    ];
  }
  if (unit === 'dozen') {
    return [
      { label: '½ doz', value: 0.5 },
      { label: '1 doz', value: 1 },
      { label: '2 doz', value: 2 },
    ];
  }
  return [
    { label: '1', value: 1 },
    { label: '2', value: 2 },
    { label: '5', value: 5 },
  ];
}
