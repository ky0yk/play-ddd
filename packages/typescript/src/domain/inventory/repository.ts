import { ResultAsync } from "neverthrow";
import type { InventorySnapshot } from "./model";

// 物理在庫スナップショットを取得する
export type LoadInventorySnapshot = (
  sku: string
) => ResultAsync<InventorySnapshot, Error>;

// 物理在庫を増減する（テスト用等）
export type AdjustPhysicalInventory = (
  sku: string,
  delta: number
) => ResultAsync<void, Error>;
