import { err, ok, type Result } from "neverthrow";
import { Context } from "../../context";
import {
  makeReservationRequestInvalidError,
  type ReservationRequestInvalidReason,
} from "../errors";

export enum ReservationStatus {
  Active = "active",
  PartiallyCommitted = "partially_committed",
  Committed = "committed",
  Cancelled = "cancelled",
  Expired = "expired",
}

export type Reservation = {
  reservationId: string;
  orderId: string;
  lineId: string;
  sku: string;
  quantity: number;
  status: ReservationStatus;
  holdUntil: string | null;
  allocatedWarehouse: string | null;
  committedQuantity: number;
};

// 在庫ホールドを表現する値（未コミット分にフォーカス）
export type ReservationHold = {
  reservationId: string;
  sku: string;
  holdQuantity: number;
};

// デフォルトのホールドTTL（必要に応じて外部で利用）
export const TTL_SECONDS = 15 * 60;

const computeHoldUntil = (now: Date, ttlSeconds: number) =>
  new Date(now.getTime() + ttlSeconds * 1000).toISOString();

export type ReservationRequest = {
  orderId: string;
  lineId: string;
  sku: string;
  quantity: number;
};

export const validateReservationRequest = (
  order: ReservationRequest
): Result<ReservationRequest, Error> => {
  const toErr = (reason: ReservationRequestInvalidReason) =>
    err(makeReservationRequestInvalidError(reason));

  if (!order.orderId || !order.lineId) return toErr("order_context_missing");
  if (!order.sku) return toErr("sku_missing");
  if (order.quantity <= 0) return toErr("quantity_non_positive");
  return ok(order);
};

type ReservationContext = Pick<Context, "clock" | "idGenerator">;

export const toReservation =
  (ctx: ReservationContext) =>
  (order: ReservationRequest): Result<Reservation, Error> => {
    const { clock, idGenerator } = ctx;

    return validateReservationRequest(order).map((valid) => {
      const issuedAt = clock.now();
      const id = idGenerator.generate();

      return {
        reservationId: id,
        orderId: valid.orderId,
        lineId: valid.lineId,
        sku: valid.sku,
        quantity: valid.quantity,
        status: ReservationStatus.Active,
        holdUntil: computeHoldUntil(issuedAt, TTL_SECONDS),
        allocatedWarehouse: null,
        committedQuantity: 0,
      } satisfies Reservation;
    });
  };

export const toReservationHold = (
  reservation: Reservation
): ReservationHold => ({
  reservationId: reservation.reservationId,
  sku: reservation.sku,
  holdQuantity: reservation.quantity - reservation.committedQuantity,
});

// 在庫ホールドとして有効かどうか（期限切れの場合はホールドしない）
export const isHoldActive = (reservation: Reservation, now: Date): boolean => {
  if (!reservation.holdUntil) return true;
  return new Date(reservation.holdUntil) > now;
};
