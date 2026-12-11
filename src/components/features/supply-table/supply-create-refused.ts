/**
 * A supply create the server turned down, carrying its reason. The add row shows the reason
 * as written; any other failure (a dropped connection, a crash) keeps the general message,
 * because its text was never written for Beth to read.
 */
export class SupplyCreateRefused extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "SupplyCreateRefused";
  }
}
