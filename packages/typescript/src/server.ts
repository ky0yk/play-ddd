import { reserveInventory } from "./usecase/reserve-inventory";
import { createInMemoryInventory } from "./infrastructure/inventory-in-memory-repo";
import { createInMemoryReservation } from "./infrastructure/reservation-in-memory-repo";
import type { ReservationRequest } from "./domain/reservation";
import type { Context } from "./context";
import { systemClock } from "./infrastructure/clock/system-clock";
import { uuidGenerator } from "./infrastructure/id-generator/uuid-generator";

const ctx: Context = {
  inventoryRepo: createInMemoryInventory(),
  reservationRepo: createInMemoryReservation(),
  clock: systemClock,
  idGenerator: uuidGenerator,
};

export const handleReserveInventory = (request: ReservationRequest) =>
  reserveInventory(ctx, request);
