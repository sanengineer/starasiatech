import { MigrationInterface, QueryRunner } from "typeorm";

export class RentalDurationMinutes1735600002000 implements MigrationInterface {
  name = "RentalDurationMinutes1735600002000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "rentals" ADD COLUMN "requestedDurationMinutes" integer NOT NULL DEFAULT 10080'
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "rentals" DROP COLUMN "requestedDurationMinutes"'
    );
  }
}
