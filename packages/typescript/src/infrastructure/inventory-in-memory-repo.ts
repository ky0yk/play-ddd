import { okAsync } from "neverthrow";
import type { InventoryRepository } from "../domain/inventory/repository";
import type { InventorySnapshot } from "../domain/inventory/model";

export const createInMemoryInventory = (
  initial: Record<string, number> = {}
): InventoryRepository => {
  const physical = new Map<string, number>(Object.entries(initial));

  const loadInventorySnapshot = (sku: string) => {
    const snapshot: InventorySnapshot = {
      sku,
      physicalQuantity: physical.get(sku) ?? 0,
    };
    return okAsync(snapshot);
  };

  return { loadInventorySnapshot };
};
