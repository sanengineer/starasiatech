import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from "typeorm";

export class InitSchema1735600000000 implements MigrationInterface {
  name = "InitSchema1735600000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');

    await queryRunner.createTable(
      new Table({
        name: "users",
        columns: [
          {
            name: "id",
            type: "uuid",
            isPrimary: true,
            default: "gen_random_uuid()",
          },
          { name: "name", type: "varchar", length: "120", isNullable: false },
          { name: "email", type: "varchar", length: "160", isNullable: false },
          {
            name: "passwordHash",
            type: "varchar",
            length: "255",
            isNullable: false,
          },
          {
            name: "role",
            type: "enum",
            enumName: "users_role_enum",
            enum: ["ADMIN", "USER"],
            default: `'USER'`,
          },
          { name: "createdAt", type: "timestamptz", default: "now()" },
          { name: "updatedAt", type: "timestamptz", default: "now()" },
        ],
      }),
      true
    );

    await queryRunner.createIndex(
      "users",
      new TableIndex({
        name: "IDX_users_email_unique",
        columnNames: ["email"],
        isUnique: true,
      })
    );

    await queryRunner.createTable(
      new Table({
        name: "books",
        columns: [
          {
            name: "id",
            type: "uuid",
            isPrimary: true,
            default: "gen_random_uuid()",
          },
          { name: "title", type: "varchar", length: "200", isNullable: false },
          { name: "author", type: "varchar", length: "160", isNullable: false },
          {
            name: "category",
            type: "varchar",
            length: "80",
            isNullable: false,
          },
          { name: "stock", type: "int", isNullable: false, default: 0 },
          { name: "createdAt", type: "timestamptz", default: "now()" },
          { name: "updatedAt", type: "timestamptz", default: "now()" },
        ],
      }),
      true
    );

    await queryRunner.createIndex(
      "books",
      new TableIndex({ name: "IDX_books_title", columnNames: ["title"] })
    );
    await queryRunner.createIndex(
      "books",
      new TableIndex({ name: "IDX_books_author", columnNames: ["author"] })
    );

    await queryRunner.createTable(
      new Table({
        name: "rentals",
        columns: [
          {
            name: "id",
            type: "uuid",
            isPrimary: true,
            default: "gen_random_uuid()",
          },
          { name: "userId", type: "uuid", isNullable: false },
          { name: "bookId", type: "uuid", isNullable: false },
          {
            name: "status",
            type: "enum",
            enumName: "rentals_status_enum",
            enum: ["BORROWED", "RETURNED", "OVERDUE"],
            default: `'BORROWED'`,
          },
          { name: "borrowedAt", type: "timestamptz", isNullable: false },
          { name: "dueAt", type: "timestamptz", isNullable: true },
          { name: "returnedAt", type: "timestamptz", isNullable: true },
          { name: "createdAt", type: "timestamptz", default: "now()" },
          { name: "updatedAt", type: "timestamptz", default: "now()" },
        ],
      }),
      true
    );

    await queryRunner.createIndex(
      "rentals",
      new TableIndex({ name: "IDX_rentals_userId", columnNames: ["userId"] })
    );
    await queryRunner.createIndex(
      "rentals",
      new TableIndex({ name: "IDX_rentals_bookId", columnNames: ["bookId"] })
    );

    await queryRunner.createForeignKey(
      "rentals",
      new TableForeignKey({
        columnNames: ["userId"],
        referencedTableName: "users",
        referencedColumnNames: ["id"],
        onDelete: "CASCADE",
      })
    );

    await queryRunner.createForeignKey(
      "rentals",
      new TableForeignKey({
        columnNames: ["bookId"],
        referencedTableName: "books",
        referencedColumnNames: ["id"],
        onDelete: "RESTRICT",
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("rentals", true);
    await queryRunner.dropTable("books", true);
    await queryRunner.dropIndex("users", "IDX_users_email_unique");
    await queryRunner.dropTable("users", true);

    await queryRunner.query('DROP TYPE IF EXISTS "rentals_status_enum"');
    await queryRunner.query('DROP TYPE IF EXISTS "users_role_enum"');
  }
}
