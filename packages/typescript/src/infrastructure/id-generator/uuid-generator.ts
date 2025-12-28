import type { IdGeneratorService } from "../../domain/service";

export const uuidGenerator: IdGeneratorService = {
  generate: () => crypto.randomUUID(),
};
