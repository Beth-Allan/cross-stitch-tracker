/**
 * One project's standing in one junction table, as the kitting rule reads it.
 *
 * `inHand` is how many of the `count` lines are bought, a part-bought one counting in proportion
 * (KIT-005): `Σ min(quantityAcquired / quantityRequired, 1)`. It is capped per line, so a surplus of
 * one supply cannot cover a shortfall in another.
 *
 * `unknown` counts the rows whose need cannot be worked out (`quantityRequired` null — a thread
 * line with no known skein length, strand structure or cut, THR-011). They have no proportion, so they
 * add nothing to `inHand` (KIT-007); they are still to buy, so `allFulfilled` is false while any
 * exists. Only threads can have one; beads and specialty always report 0.
 *
 * A thread whose need is only so far adds nothing and is still to buy in the same way (KIT-009), but
 * is not in `unknown`: it has a need, which may grow.
 */
export type SupplyRollup = {
  count: number;
  inHand: number;
  unknown: number;
  allFulfilled: boolean;
  anyAcquired: boolean;
};

export type ProjectSupplies = {
  threads: SupplyRollup;
  beads: SupplyRollup;
  specialty: SupplyRollup;
};
