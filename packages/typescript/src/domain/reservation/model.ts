import { err, ok, type Result } from "neverthrow";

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

export type ReservationFactoryDeps = {
  now: () => Date;
  generateId: () => string;
  ttlSeconds: number;
};

export const validateReservationRequest = (
  order: ReservationRequest
): Result<ReservationRequest, Error> => {
  if (!order.orderId || !order.lineId)
    return err(new Error("orderId/lineId required"));
  if (!order.sku) return err(new Error("sku required"));
  if (order.quantity <= 0) return err(new Error("quantity must be > 0"));
  return ok(order);
};

export const toReservation = (
  order: ReservationRequest,
  deps: ReservationFactoryDeps
): Result<Reservation, Error> => {
  const { now, generateId, ttlSeconds } = deps;

  return validateReservationRequest(order).map((valid) => {
    const issuedAt = now();
    return {
      reservationId: generateId(),
      orderId: valid.orderId,
      lineId: valid.lineId,
      sku: valid.sku,
      quantity: valid.quantity,
      status: ReservationStatus.Active,
      holdUntil: computeHoldUntil(issuedAt, ttlSeconds),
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
