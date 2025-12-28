import { ResultAsync } from "neverthrow";
import type { InventorySnapshot } from "./model";

export type InventoryRepository = {
  loadInventorySnapshot: (sku: string) => ResultAsync<InventorySnapshot, Error>;
};
