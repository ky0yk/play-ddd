import { okAsync } from "neverthrow";

import type { ReservationRepository } from "../domain/reservation/repository";
import { Reservation, ReservationStatus } from "../domain/reservation/model";

export const createInMemoryReservation = (): ReservationRepository => {
  const store = new Map<string, Reservation>();

  const save = (reservation: Reservation) => {
    store.set(reservation.reservationId, reservation);
    return okAsync(undefined);
  };

  const findById = (id: string) => okAsync(store.get(id) ?? null);

  // ホールド中の予約（Active/PartiallyCommitted）を返す
  const findActivesBySku = (sku: string) =>
    okAsync(
      Array.from(store.values()).filter(
        (r) =>
          r.sku === sku &&
          (r.status === ReservationStatus.Active ||
            r.status === ReservationStatus.PartiallyCommitted)
      )
    );

  return {
    save,
    findById,
    findActivesBySku,
  };
};
