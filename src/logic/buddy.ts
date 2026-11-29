import { Companion, companionById } from './companion';
import { PIPS } from './hydration';

/**
 * The animal living in the Today pond. It is always the onboarding personality animal.
 * When that animal is Pip the penguin, the chosen Pips colourway dresses it up, so the
 * collection still matters; other animals keep their own colours.
 */
export function pondBuddy(companionId: string | undefined | null, activePip: string | undefined | null): Companion {
  const base = companionById(companionId);
  if (base.species !== 'penguin') return base;
  const look = PIPS.find((p) => p.id === activePip) ?? PIPS[0];
  return { ...base, name: look.name, body: look.body, belly: look.belly, accent: look.gill };
}
