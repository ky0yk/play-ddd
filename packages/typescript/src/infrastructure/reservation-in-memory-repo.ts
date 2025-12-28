import { okAsync } from "neverthrow";

import type {
  FindActiveReservationsBySku,
  FindReservationById,
  SaveReservation,
} from "../domain/reservation/repository";
import { Reservation, ReservationStatus } from "../domain/reservation/model";

const store = new Map<string, Reservation>();

export const saveReservation: SaveReservation = (reservation: Reservation) => {
  store.set(reservation.reservationId, reservation);
  return okAsync(undefined);
};

export const findReservationById: FindReservationById = (id: string) =>
  okAsync(store.get(id) ?? null);

// ホールド中の予約（Active/PartiallyCommitted）を返す
export const findActiveReservationsBySku: FindActiveReservationsBySku = (
  sku: string
) =>
  okAsync(
    Array.from(store.values()).filter(
      (r) =>
        r.sku === sku &&
        (r.status === ReservationStatus.Active ||
          r.status === ReservationStatus.PartiallyCommitted)
    )
  );
