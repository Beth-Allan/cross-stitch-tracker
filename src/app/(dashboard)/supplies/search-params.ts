import {
  createSearchParamsCache,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";
import {
  FAMILY_FILTERS,
  SUPPLY_SORT_DIRS,
  SUPPLY_SORT_FIELDS,
  SUPPLY_TABS,
} from "@/lib/utils/supply-catalog-page";

export const SUPPLY_VIEWS = ["grid", "table"] as const;

export const suppliesSearchParams = {
  tab: parseAsStringLiteral(SUPPLY_TABS).withDefault("threads"),
  brand: parseAsString.withDefault(""),
  family: parseAsStringLiteral(FAMILY_FILTERS),
  q: parseAsString.withDefault(""),
  sort: parseAsStringLiteral(SUPPLY_SORT_FIELDS).withDefault("code"),
  dir: parseAsStringLiteral(SUPPLY_SORT_DIRS).withDefault("asc"),
  page: parseAsInteger.withDefault(1),
  view: parseAsStringLiteral(SUPPLY_VIEWS),
};

export const suppliesSearchParamsCache = createSearchParamsCache(suppliesSearchParams);
