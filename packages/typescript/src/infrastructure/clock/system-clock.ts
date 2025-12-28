import type { ClockService } from "../../domain/service";

export const systemClock: ClockService = {
  now: () => new Date(),
};
