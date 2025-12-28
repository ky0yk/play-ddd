import { ResultAsync } from "neverthrow";
import type { Reservation } from "./model";

export type SaveReservation = (
  reservation: Reservation
) => ResultAsync<void, Error>;

export type FindReservationById = (
  id: string
) => ResultAsync<Reservation | null, Error>;

export type FindActiveReservationsBySku = (
  sku: string
) => ResultAsync<Reservation[], Error>;
