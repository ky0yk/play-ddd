import { err, ok, type Result } from "neverthrow";
import { makeInsufficientInventoryError } from "../errors";
import type { ReservationRequest, ReservationHold } from "../reservation/model";
import type { InventorySnapshot } from "./model";

export type AvailabilityInput = {
  request: ReservationRequest;
  inventory: InventorySnapshot;
  // ホールド中の予約（Active/PartiallyCommitted の未コミット分が在庫を握る）
  holds: ReservationHold[];
};

export type AvailabilitySnapshot = AvailabilityInput & {
  heldQuantity: number;
  availableQuantity: number; // 可用在庫
};

// ホールド量と可用在庫を計算したスナップショットを生成する
const calculateAvailability = (
  input: AvailabilityInput
): AvailabilitySnapshot => {
  const heldQuantity = input.holds.reduce(
    (sum, hold) => sum + hold.holdQuantity,
    0
  );
  const availableQuantity = input.inventory.physicalQuantity - heldQuantity;
  return { ...input, heldQuantity, availableQuantity };
};

export const verifyAvailability = (
  input: AvailabilityInput
): Result<AvailabilitySnapshot, Error> => {
  const snapshot = calculateAvailability(input);
  return snapshot.availableQuantity >= snapshot.request.quantity
    ? ok(snapshot)
    : err(
        makeInsufficientInventoryError(
          snapshot.request.sku,
          snapshot.request.quantity,
          snapshot.availableQuantity
        )
      );
};
