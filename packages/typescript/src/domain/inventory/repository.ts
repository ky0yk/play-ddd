import { ResultAsync } from "neverthrow";
import type { InventorySnapshot } from "./model";
import type { ReservationError } from "../errors";

export type InventoryRepository = {
  loadInventorySnapshot: (sku: string) => ResultAsync<InventorySnapshot, ReservationError>;
};
