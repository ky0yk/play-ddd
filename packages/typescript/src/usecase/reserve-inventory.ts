import { okAsync, ResultAsync } from "neverthrow";

import { TTL_SECONDS, toReservation } from "../domain/reservation";
import type { ReservationRequest } from "../domain/reservation";
import type { LoadInventorySnapshot } from "../domain/inventory/repository";
import type {
  FindActiveReservationsBySku,
  SaveReservation,
} from "../domain/reservation/repository";
import {
  AvailabilityInput,
  verifyAvailability,
} from "../domain/inventory";
import { toReservationHold } from "../domain/reservation/model";

export type { ReservationRequest } from "../domain/reservation";

// 在庫スナップショットと既存予約を取得し、可用性判定用の入力にまとめる
const fetchAvailabilityContext =
  (
    loadInventorySnapshot: LoadInventorySnapshot,
    findActiveReservationsBySku: FindActiveReservationsBySku
  ) =>
  (request: ReservationRequest): ResultAsync<AvailabilityInput, Error> =>
    ResultAsync.combine([
      loadInventorySnapshot(request.sku),
      findActiveReservationsBySku(request.sku),
    ]).map(([inventory, heldReservations]) => ({
      request,
      inventory,
      holds: heldReservations.map(toReservationHold),
    }));

/**
 * 在庫予約ユースケース:
 * 注文を受け取り、在庫が確保できる場合は予約を作成し保存する
 */
export const reserveInventory = (
  loadInventorySnapshot: LoadInventorySnapshot,
  findActiveReservationsBySku: FindActiveReservationsBySku,
  saveReservation: SaveReservation
) => {
  // inject
  const fetchAvailability = fetchAvailabilityContext(
    loadInventorySnapshot,
    findActiveReservationsBySku
  );
  const buildReservation = (request: ReservationRequest) =>
    toReservation(request, {
      now: () => new Date(),
      generateId: () => crypto.randomUUID(),
      ttlSeconds: TTL_SECONDS,
    });

  return (request: ReservationRequest): ResultAsync<void, Error> =>
    okAsync(request)
      .andThen(fetchAvailability)
      .andThen(verifyAvailability)
      .andThen((availability) => buildReservation(availability.request))
      .andThen(saveReservation);
};
