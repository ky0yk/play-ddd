import { errAsync, okAsync, ResultAsync } from "neverthrow";

import type { ReservationRequest } from "../domain/reservation";
import {
  toReservation,
  toReservationHold,
  isHoldActive,
  validateReservationRequest,
} from "../domain/reservation/model";
import type { Context } from "../context";
import { AvailabilityInput, verifyAvailability } from "../domain/inventory";
import type { ReservationError } from "../domain/errors";

export type { ReservationRequest } from "../domain/reservation";

// 在庫スナップショットと既存予約を取得し、可用性判定用の入力にまとめる
const fetchAvailability =
  (ctx: Context) =>
  (
    request: ReservationRequest
  ): ResultAsync<AvailabilityInput, ReservationError> =>
    ResultAsync.combine([
      ctx.inventoryRepo.loadInventorySnapshot(request.sku),
      ctx.reservationRepo.findActivesBySku(request.sku),
    ]).map(([inventory, heldReservations]) => ({
      request,
      inventory,
      // 期限切れの予約は可用在庫算出から除外する
      holds: heldReservations
        .filter((r) => isHoldActive(r, ctx.clock.now()))
        .map(toReservationHold),
    }));

/**
 * 在庫予約ユースケース:
 * リクエストを受け取り、在庫が確保できる場合は予約を作成し保存する
 */
export const reserveInventory = (
  ctx: Context,
  request: ReservationRequest
): ResultAsync<void, ReservationError> => {
  return okAsync<ReservationRequest, ReservationError>(request)
    .andThen((req) => {
      const validated = validateReservationRequest(req);
      return validated.isOk()
        ? okAsync(validated.value)
        : errAsync(validated.error);
    })
    .andThen(fetchAvailability(ctx))
    .andThen(verifyAvailability)
    .andThen((availability) => toReservation(ctx)(availability.request))
    .andThen(ctx.reservationRepo.save);
};
