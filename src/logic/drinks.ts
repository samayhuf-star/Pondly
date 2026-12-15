export type DrinkId = 'water' | 'tea' | 'coffee' | 'juice' | 'milk' | 'sparkling' | 'sports';

export interface DrinkDef {
  id: DrinkId;
  label: string;
  emoji: string;
  /** Share of the poured volume that counts toward the daily goal. */
  factor: number;
}

export const DRINKS: DrinkDef[] = [
  { id: 'water', label: 'Water', emoji: '💧', factor: 1 },
  { id: 'tea', label: 'Tea', emoji: '🍵', factor: 0.9 },
  { id: 'coffee', label: 'Coffee', emoji: '☕', factor: 0.8 },
  { id: 'juice', label: 'Juice', emoji: '🧃', factor: 0.85 },
  { id: 'milk', label: 'Milk', emoji: '🥛', factor: 0.9 },
  { id: 'sparkling', label: 'Sparkling water', emoji: '🫧', factor: 1 },
  { id: 'sports', label: 'Sports drink', emoji: '🥤', factor: 0.95 },
];

export const DEFAULT_DRINK: DrinkId = 'water';

export function isDrinkId(v: unknown): v is DrinkId {
  return typeof v === 'string' && DRINKS.some((d) => d.id === v);
}

/** Unknown or missing ids (logs written before drink types existed) are water. */
export function drinkById(id: unknown): DrinkDef {
  return DRINKS.find((d) => d.id === id) ?? DRINKS[0];
}

/** Millilitres that count toward the goal for a poured amount of a drink. */
export function effectiveMl(ml: number, drink?: unknown): number {
  return Math.round(ml * drinkById(drink).factor);
}
