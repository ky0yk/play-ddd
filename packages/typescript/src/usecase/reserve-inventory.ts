import { okAsync, ResultAsync } from "neverthrow";

import type { ReservationRequest } from "../domain/reservation";
import { toReservation, toReservationHold } from "../domain/reservation/model";
import type { Context } from "../context";
import { AvailabilityInput, verifyAvailability } from "../domain/inventory";

export type { ReservationRequest } from "../domain/reservation";

// 在庫スナップショットと既存予約を取得し、可用性判定用の入力にまとめる
const fetchAvailability =
  (ctx: Context) =>
  (request: ReservationRequest): ResultAsync<AvailabilityInput, Error> =>
    ResultAsync.combine([
      ctx.inventoryRepo.loadInventorySnapshot(request.sku),
      ctx.reservationRepo.findActivesBySku(request.sku),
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
  ctx: Context,
  request: ReservationRequest
): ResultAsync<void, Error> => {
  return okAsync(request)
    .andThen(fetchAvailability(ctx))
    .andThen(verifyAvailability)
    .andThen((availability) => toReservation(ctx)(availability.request))
    .andThen(ctx.reservationRepo.save);
};
