import { naturalSortByCode } from "@/lib/utils/natural-sort";
import { searchText } from "@/lib/utils/search-text";
import type { SupplySearchResult, SupplyType } from "./types";

/** How old the list may be before `prepare`, or a search with no match, loads it again. */
const TRUSTED_FOR_MS = 10_000;

interface SearchableSupply {
  item: SupplySearchResult;
  code: string;
  name: string;
  /** The number, name, brand and line together, for a search that names more than one of them. */
  everything: string;
}

/**
 * Every supply, loaded once and searched in the browser, so the matches follow the typing with no
 * wait for the server. Each supply table's adapter holds one for as long as its page is open.
 *
 * A supply made on the page joins the list through `add`. A change made elsewhere (another tab,
 * another computer) arrives with the next load: `prepare` is called again on coming back to the
 * page, and a search with no match loads the list again before saying so.
 */
export class SupplySearchList {
  private supplies: SearchableSupply[] | null = null;
  private loadedAt = 0;
  private loading: Promise<void> | null = null;
  /** Made on this page and not yet in a list the server has sent, keyed by id. */
  private made = new Map<string, SupplySearchResult>();

  /**
   * Loads the list ahead of a search, unless the one held is fresh. A failure is left for the
   * search to meet, which it does only when there is no older list to answer from.
   */
  prepare(): void {
    if (!this.isFresh()) this.load().catch(logLoadFailure);
  }

  /** The matches, by number. Rejects only when no list has ever loaded and this load fails. */
  async search(type: SupplyType, query: string): Promise<SupplySearchResult[]> {
    if (!this.supplies) await this.load();
    // A newer list is on its way: wait for it, and make do with this one if it does not come
    else if (this.loading) await this.loading.catch(logLoadFailure);
    const found = this.find(type, query);
    if (found.length > 0 || this.isFresh()) return found;

    await this.load().catch(logLoadFailure);
    return this.find(type, query);
  }

  add(item: SupplySearchResult): void {
    this.made.set(item.id, item);
    if (this.supplies) this.setSupplies(this.supplies.map((supply) => supply.item));
  }

  private isFresh(): boolean {
    return this.supplies !== null && Date.now() - this.loadedAt < TRUSTED_FOR_MS;
  }

  private load(): Promise<void> {
    this.loading ??= fetchSearchList()
      .then((items) => {
        this.loadedAt = Date.now();
        this.setSupplies(items);
      })
      .finally(() => {
        this.loading = null;
      });
    return this.loading;
  }

  private setSupplies(items: SupplySearchResult[]): void {
    for (const item of items) this.made.delete(item.id);
    this.supplies = [...items, ...this.made.values()].sort(byNumber).map(searchable);
  }

  /**
   * A supply whose number or name holds the text as typed. Only when there is none are the words
   * looked for one by one, in the brand and line as well ("Weeks Navy"), so that "or", on the way
   * to "orange", does not bring all of Weeks Dye Works with it.
   */
  private find(type: SupplyType, query: string): SupplySearchResult[] {
    const text = searchText(query);
    const words = text.split(/\s+/);
    const ofType = (this.supplies ?? []).filter(({ item }) => item.type === type);
    const direct = ofType.filter(({ code, name }) => code.includes(text) || name.includes(text));
    const found =
      direct.length > 0
        ? direct
        : ofType.filter(({ everything }) => words.every((word) => everything.includes(word)));
    return found.map(({ item }) => item);
  }
}

function logLoadFailure(error: unknown): void {
  console.error("Supply list load failed:", error);
}

async function fetchSearchList(): Promise<SupplySearchResult[]> {
  const response = await fetch("/api/supplies/search-list", { cache: "no-store" });
  if (!response.ok) throw new Error(`The supply list answered ${response.status}`);
  return response.json();
}

function searchable(item: SupplySearchResult): SearchableSupply {
  return {
    item,
    code: searchText(item.code),
    name: searchText(item.name),
    everything: searchText(
      [item.code, item.name, item.brandName, item.lineName].filter(Boolean).join(" "),
    ),
  };
}

function byNumber(a: SupplySearchResult, b: SupplySearchResult): number {
  return (
    naturalSortByCode(a.code, b.code) ||
    naturalSortByCode(a.brandName, b.brandName) ||
    naturalSortByCode(a.lineName ?? "", b.lineName ?? "") ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}
