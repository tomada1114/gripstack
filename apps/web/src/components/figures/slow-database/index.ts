import { createThemeFigures } from "@/components/figures/figure";
import { BTree } from "@/components/figures/slow-database/b-tree";
import { ColumnOrder } from "@/components/figures/slow-database/column-order";
import { FullScan } from "@/components/figures/slow-database/full-scan";
import { Trigram } from "@/components/figures/slow-database/trigram";
import { WriteCost } from "@/components/figures/slow-database/write-cost";

export const SlowDatabaseFigures = createThemeFigures({
  "full-scan": FullScan,
  btree: BTree,
  "column-order": ColumnOrder,
  trigram: Trigram,
  "write-cost": WriteCost,
});
