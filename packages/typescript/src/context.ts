import type { InventoryRepository } from "./domain/inventory/repository";
import type { ReservationRepository } from "./domain/reservation/repository";
import type { ClockService, IdGeneratorService } from "./domain/service";

export type Context = {
  inventoryRepo: InventoryRepository;
  reservationRepo: ReservationRepository;
  clock: ClockService;
  idGenerator: IdGeneratorService;
};
