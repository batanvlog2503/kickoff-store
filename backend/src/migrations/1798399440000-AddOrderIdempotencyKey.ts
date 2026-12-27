import type { MigrationInterface, QueryRunner } from 'typeorm';

// Mã chống đặt trùng đơn, xem modules/orders/idempotency-key.ts
export class AddOrderIdempotencyKey1798399440000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    // Database từng chạy bằng synchronize có thể đã có cột này rồi
    if (await queryRunner.hasColumn('orders', 'idempotency_key')) return;

    await queryRunner.query(
      `ALTER TABLE "orders" ADD "idempotency_key" character varying(64)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "uq_orders_user_idempotency" UNIQUE ("user_id", "idempotency_key")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "uq_orders_user_idempotency"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN "idempotency_key"`,
    );
  }
}
