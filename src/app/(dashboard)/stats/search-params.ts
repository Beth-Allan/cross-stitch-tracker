import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";
import { STATUS_GROUPS } from "@/lib/utils/status-groups";
import { SESSION_SORT_DIRS, SESSION_SORT_FIELDS } from "@/lib/validations/session";

export const sessionHistorySearchParams = {
  page: parseAsInteger.withDefault(1),
  sort: parseAsStringLiteral(SESSION_SORT_FIELDS).withDefault("date"),
  dir: parseAsStringLiteral(SESSION_SORT_DIRS).withDefault("desc"),
  project: parseAsString.withDefault("all"),
};

export const statsSearchParamsCache = createSearchParamsCache({
  ...sessionHistorySearchParams,
  status: parseAsArrayOf(parseAsStringLiteral([...STATUS_GROUPS]), ",").withDefault([]),
});
