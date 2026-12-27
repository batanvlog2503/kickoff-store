import type { MigrationInterface, QueryRunner } from 'typeorm';

// Đánh dấu tài khoản đã chứng minh email là của mình
export class AddUserEmailVerified1798399450000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "email_verified" boolean NOT NULL DEFAULT false`,
    );
    // Tài khoản có từ trước khi web biết xác nhận email thì coi như đã xác nhận,
    // nếu không khách cũ bỗng dưng không đặt hàng được
    await queryRunner.query(`UPDATE "users" SET "email_verified" = true`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "email_verified"`);
  }
}
