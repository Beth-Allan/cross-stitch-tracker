import { createSearchParamsCache, parseAsInteger, parseAsStringLiteral } from "nuqs/server";
import { SESSION_SORT_DIRS, SESSION_SORT_FIELDS } from "@/lib/validations/session";

export const sessionsSearchParams = {
  page: parseAsInteger.withDefault(1),
  sort: parseAsStringLiteral(SESSION_SORT_FIELDS).withDefault("date"),
  dir: parseAsStringLiteral(SESSION_SORT_DIRS).withDefault("desc"),
};

export const sessionsSearchParamsCache = createSearchParamsCache(sessionsSearchParams);
