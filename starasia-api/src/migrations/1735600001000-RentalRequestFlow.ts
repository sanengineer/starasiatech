import { MigrationInterface, QueryRunner } from "typeorm";

export class RentalRequestFlow1735600001000 implements MigrationInterface {
  name = "RentalRequestFlow1735600001000";
  transaction = false;

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "rentals_status_enum" ADD VALUE IF NOT EXISTS 'REQUESTED'`
    );
    await queryRunner.query(
      `ALTER TYPE "rentals_status_enum" ADD VALUE IF NOT EXISTS 'REJECTED'`
    );

    await queryRunner.query(
      `ALTER TABLE "rentals" ALTER COLUMN "status" SET DEFAULT 'REQUESTED'`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "rentals" ALTER COLUMN "status" SET DEFAULT 'BORROWED'`
    );
    // Note: Postgres enums cannot easily remove values; we keep REQUESTED/REJECTED.
  }
}
