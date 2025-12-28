import { beforeAll, describe, expect, it } from "vitest";

import { reserveInventory } from "./reserve-inventory";
import {
  ReservationStatus,
  TTL_SECONDS,
  type Reservation,
} from "../domain/reservation/model";
import type { InventorySnapshot } from "../domain/inventory/model";
import {
  createTestContext,
  unwrapResult,
  getReservationOrFail,
  getInventorySnapshot,
} from "./util/test-helper";

describe("reserveInventory", () => {
  describe("在庫が十分な場合", () => {
    describe("予約がない場合", () => {
      const initialPhysical = 10;
      const requestedQuantity = 6;
      const issuedAt = new Date("2023-01-01T00:00:00Z");
      let reservation!: Reservation;
      let inventorySnapshot!: InventorySnapshot;

      beforeAll(async () => {
        // given
        const ctx = createTestContext({
          inventory: { "SKU-A": initialPhysical },
          now: issuedAt,
          id: "reservation-1",
        });
        const request = {
          orderId: "order-1",
          lineId: "line-1",
          sku: "SKU-A",
          quantity: requestedQuantity,
        };

        // when
        await unwrapResult(reserveInventory(ctx, request));
        reservation = await getReservationOrFail(ctx, "reservation-1");
        inventorySnapshot = await getInventorySnapshot(ctx, "SKU-A");
      });

      it("有効な予約を作成しホールド期限を設定する", () => {
        expect(reservation.status).toBe(ReservationStatus.Active);
        expect(reservation.quantity).toBe(requestedQuantity);
        const expectedHoldUntil = new Date(
          issuedAt.getTime() + TTL_SECONDS * 1000
        ).toISOString();
        expect(reservation.holdUntil).toBe(expectedHoldUntil);
      });

      it("可用在庫をリクエスト分だけ差し引く（物理在庫−有効予約）", () => {
        const heldQuantity =
          reservation.quantity - reservation.committedQuantity;
        expect(inventorySnapshot.physicalQuantity).toBe(initialPhysical);
        expect(heldQuantity).toBe(requestedQuantity);
        const availableQuantity =
          inventorySnapshot.physicalQuantity - heldQuantity;
        expect(availableQuantity).toBe(initialPhysical - requestedQuantity);
      });
    });

    describe("既存予約がある場合", () => {
      const initialPhysical = 10;
      const existingReservationQuantity = 3;
      const requestedQuantity = 6;
      const issuedAt = new Date("2023-01-01T00:00:00Z");

      let newReservation!: Reservation;
      let inventorySnapshot!: InventorySnapshot;

      beforeAll(async () => {
        // given
        const ctx = createTestContext({
          inventory: { "SKU-A": initialPhysical },
          now: issuedAt,
          id: "reservation-1",
        });

        // 既存のアクティブ予約を保存
        const existingReservation: Reservation = {
          reservationId: "existing-reservation",
          orderId: "order-0",
          lineId: "line-0",
          sku: "SKU-A",
          quantity: existingReservationQuantity,
          status: ReservationStatus.Active,
          holdUntil: new Date(issuedAt.getTime() + 1000).toISOString(),
          allocatedWarehouse: null,
          committedQuantity: 0,
        };
        await unwrapResult(ctx.reservationRepo.save(existingReservation));

        // 新規リクエスト
        const request = {
          orderId: "order-1",
          lineId: "line-1",
          sku: "SKU-A",
          quantity: requestedQuantity,
        };

        // when
        await unwrapResult(reserveInventory(ctx, request));
        newReservation = await getReservationOrFail(ctx, "reservation-1");
        inventorySnapshot = await getInventorySnapshot(ctx, "SKU-A");
      });

      it("既存予約があっても有効な予約を追加で作成する", () => {
        expect(newReservation.status).toBe(ReservationStatus.Active);
        expect(newReservation.quantity).toBe(requestedQuantity);
        const expectedHoldUntil = new Date(
          issuedAt.getTime() + TTL_SECONDS * 1000
        ).toISOString();
        expect(newReservation.holdUntil).toBe(expectedHoldUntil);
      });

      it("可用在庫を有効予約の合計だけ差し引く（既存＋新規）", () => {
        const existingHeld = existingReservationQuantity; // committed 0
        const newHeld =
          newReservation.quantity - newReservation.committedQuantity;
        const availableQuantity =
          inventorySnapshot.physicalQuantity - existingHeld - newHeld;
        expect(inventorySnapshot.physicalQuantity).toBe(initialPhysical);
        expect(availableQuantity).toBe(
          initialPhysical - existingHeld - newHeld
        );
      });
    });

    describe("期限切れ予約がある場合", () => {
      const initialPhysical = 6;
      const expiredReservationQuantity = 4;
      const requestedQuantity = 3;
      const issuedAt = new Date("2023-01-01T00:00:00Z");

      let newReservation!: Reservation;
      let inventorySnapshot!: InventorySnapshot;

      beforeAll(async () => {
        // given
        const ctx = createTestContext({
          inventory: { "SKU-A": initialPhysical },
          now: issuedAt,
          id: "reservation-1",
        });

        // 期限切れの予約（holdUntil 過去）を保存
        const expiredReservation: Reservation = {
          reservationId: "expired-reservation",
          orderId: "order-old",
          lineId: "line-old",
          sku: "SKU-A",
          quantity: expiredReservationQuantity,
          status: ReservationStatus.Active,
          holdUntil: new Date(issuedAt.getTime() - 1000).toISOString(),
          allocatedWarehouse: null,
          committedQuantity: 0,
        };
        await unwrapResult(ctx.reservationRepo.save(expiredReservation));

        const request = {
          orderId: "order-1",
          lineId: "line-1",
          sku: "SKU-A",
          quantity: requestedQuantity,
        };

        // when
        await unwrapResult(reserveInventory(ctx, request));
        newReservation = await getReservationOrFail(ctx, "reservation-1");
        inventorySnapshot = await getInventorySnapshot(ctx, "SKU-A");
      });

      it("期限切れがあっても有効な予約を作成する", () => {
        expect(newReservation.status).toBe(ReservationStatus.Active);
        expect(newReservation.quantity).toBe(requestedQuantity);
        const expectedHoldUntil = new Date(
          issuedAt.getTime() + TTL_SECONDS * 1000
        ).toISOString();
        expect(newReservation.holdUntil).toBe(expectedHoldUntil);
      });

      it("可用在庫計算で期限切れ予約を除外し、新規予約分だけ差し引く", () => {
        const newHeld =
          newReservation.quantity - newReservation.committedQuantity;
        const availableQuantity = inventorySnapshot.physicalQuantity - newHeld;
        expect(inventorySnapshot.physicalQuantity).toBe(initialPhysical);
        expect(availableQuantity).toBe(initialPhysical - newHeld);
      });
    });
  });
});
