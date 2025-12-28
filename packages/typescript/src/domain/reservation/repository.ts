import { ResultAsync } from "neverthrow";
import type { Reservation } from "./model";

export type ReservationRepository = {
  save: (reservation: Reservation) => ResultAsync<void, Error>;
  findById: (id: string) => ResultAsync<Reservation | null, Error>;
  findActivesBySku: (sku: string) => ResultAsync<Reservation[], Error>;
};
