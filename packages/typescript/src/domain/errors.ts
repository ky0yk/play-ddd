export type InsufficientInventoryError = {
  type: "reservation.insufficient_inventory";
  sku: string;
  requested: number;
  available: number;
  message: string;
};

export type ReservationRequestInvalidReason =
  | "order_context_missing"
  | "sku_missing"
  | "quantity_non_positive";

export type ReservationRequestInvalidError = {
  type: "reservation.invalid_request";
  reason: ReservationRequestInvalidReason;
  message: string;
};

export type ReservationError =
  | InsufficientInventoryError
  | ReservationRequestInvalidError;

export const makeInsufficientInventoryError = (
  sku: string,
  requested: number,
  available: number
): InsufficientInventoryError => ({
  type: "reservation.insufficient_inventory",
  sku,
  requested,
  available,
  message: `Insufficient inventory for ${sku}: requested ${requested}, available ${available}`,
});

export const makeReservationRequestInvalidError = (
  reason: ReservationRequestInvalidReason
): ReservationRequestInvalidError => ({
  type: "reservation.invalid_request",
  reason,
  message: reservationInvalidMessageFromReason(reason),
});

const reservationInvalidMessageFromReason = (
  reason: ReservationRequestInvalidReason
): string => {
  switch (reason) {
    case "order_context_missing":
      return "orderId/lineId is required for reservation";
    case "sku_missing":
      return "sku is required for reservation";
    case "quantity_non_positive":
      return "quantity must be greater than zero";
  }
};
