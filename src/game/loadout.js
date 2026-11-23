import { WEAPON_ORDER, STARTING_WEAPON } from '../config.js';

/** The weapons Lucy carries and the one in her hand. */
export function defaultLoadout() {
  return { weapons: [STARTING_WEAPON], weapon: STARTING_WEAPON };
}

/** A loadout from untrusted data (a save, a caller): known weapons only, in order, always the dagger. */
export function cleanLoadout(data) {
  const listed = Array.isArray(data?.weapons) ? data.weapons : [];
  const owned = new Set([STARTING_WEAPON, ...listed]);
  const weapons = WEAPON_ORDER.filter((w) => owned.has(w));
  return { weapons, weapon: weapons.includes(data?.weapon) ? data.weapon : STARTING_WEAPON };
}
