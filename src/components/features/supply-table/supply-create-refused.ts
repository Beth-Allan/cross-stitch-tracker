/**
 * A supply create the server answered with a failure, carrying the action's own words. The add
 * row shows them as written, as it does an update's; a thrown failure (a dropped connection)
 * keeps the general message, because its text was never written for Beth to read.
 */
export class SupplyCreateRefused extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "SupplyCreateRefused";
  }
}
