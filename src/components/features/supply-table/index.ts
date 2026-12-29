/**
 * Public API for the Unified Supply Table component system.
 *
 * Consumers (project detail page, supply takeover flow)
 * import from this barrel file. Internal sub-components
 * (AddRow, DataRow, SectionDivider, Footer) are implementation details
 * and are NOT exported.
 */

// Components
export { SupplyTable } from "./supply-table";
export { StatusDonut } from "./status-donut";

// The supply search, which a part's colours box shares
export { InlineCreateDialog } from "./inline-create-dialog";
export { SegmentedTypeToggle } from "./segmented-type-toggle";
export { SupplySearchInput } from "./supply-search-input";
export { SupplySearchResults } from "./supply-search-results";
export { orderByBrand } from "./search-order";
export { useSupplySearch } from "./use-supply-search";

// Types
export type {
  SupplyTableAdapter,
  SupplyTableProps,
  SupplyRow,
  SupplySearchResult,
  CalcParams,
  FabricOption,
  CreateSupplyData,
  SupplyType,
  Result,
} from "./types";
export { DEFAULT_CALC_PARAMS } from "./types";
export { countFor, projectCalcParams, skeinLineOf } from "./thread-need";
export { newestFirst } from "./newest-first";
export { SupplyCreateRefused } from "./supply-create-refused";

// Adapters
export { ServerActionAdapter } from "./server-action-adapter";
export { CreationFlowAdapter } from "./creation-flow-adapter";
