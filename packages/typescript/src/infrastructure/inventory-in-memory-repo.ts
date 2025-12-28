import { okAsync } from "neverthrow";
import type {
  LoadInventorySnapshot,
  AdjustPhysicalInventory,
} from "../domain/inventory/repository";
import type { InventorySnapshot } from "../domain/inventory/model";

const physical = new Map<string, number>();

export const loadInventorySnapshot: LoadInventorySnapshot = (sku: string) => {
  const snapshot: InventorySnapshot = {
    sku,
    physicalQuantity: physical.get(sku) ?? 0,
  };
  return okAsync(snapshot);
};

export const adjustPhysicalInventory: AdjustPhysicalInventory = (
  sku: string,
  delta: number
) => {
  const cur = physical.get(sku) ?? 0;
  physical.set(sku, cur + delta);
  return okAsync(undefined);
};

// テスト・セットアップ用に在庫を初期化する
export const seedInventory = (initial: Record<string, number>) => {
  physical.clear();
  Object.entries(initial).forEach(([sku, qty]) => physical.set(sku, qty));
};
