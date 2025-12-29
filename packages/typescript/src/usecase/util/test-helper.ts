import type { Result, ResultAsync } from "neverthrow";

import type { Context } from "../../context";
import { createInMemoryInventory } from "../../infrastructure/inventory-in-memory-repo";
import { createInMemoryReservation } from "../../infrastructure/reservation-in-memory-repo";
import type { Reservation } from "../../domain/reservation/model";
import type { InventorySnapshot } from "../../domain/inventory/model";

type TestContextOptions = {
  inventory?: Record<string, number>;
  now?: Date;
  id?: string;
};

// テスト用のコンテキストを組み立てるヘルパー
export const createTestContext = (options: TestContextOptions = {}): Context => {
  const {
    inventory = {},
    now = new Date("2023-01-01T00:00:00Z"),
    id = "reservation-1",
  } = options;

  return {
    inventoryRepo: createInMemoryInventory(inventory),
    reservationRepo: createInMemoryReservation(),
    clock: { now: () => now },
    idGenerator: { generate: () => id },
  };
};

// ResultAsync を _unsafeUnwrap する簡易ヘルパー（テスト専用）
export const unwrapResult = async <T, E = unknown>(
  result: ResultAsync<T, E> | Result<T, E>
): Promise<T> => (await result)._unsafeUnwrap();

// レポジトリを通した取得をラップするヘルパー（テスト用）
export const getReservationOrFail = async (
  ctx: Context,
  id: string
): Promise<Reservation> => {
  const reservation = await unwrapResult(ctx.reservationRepo.findById(id));
  if (!reservation) throw new Error(`reservation not found: ${id}`);
  return reservation;
};

export const getInventorySnapshot = async (
  ctx: Context,
  sku: string
): Promise<InventorySnapshot> =>
  unwrapResult(ctx.inventoryRepo.loadInventorySnapshot(sku));
