import { MigrationInterface, QueryRunner } from "typeorm";

export class BookContent1735600003000 implements MigrationInterface {
  name = "BookContent1735600003000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "books" ADD COLUMN "content" text NOT NULL DEFAULT \'\''
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "books" DROP COLUMN "content"');
  }
}
