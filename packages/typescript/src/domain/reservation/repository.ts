import { ResultAsync } from "neverthrow";
import type { Reservation } from "./model";
import type { ReservationError } from "../errors";

export type ReservationRepository = {
  save: (reservation: Reservation) => ResultAsync<void, ReservationError>;
  findById: (id: string) => ResultAsync<Reservation | null, ReservationError>;
  findActivesBySku: (sku: string) => ResultAsync<Reservation[], ReservationError>;
};
