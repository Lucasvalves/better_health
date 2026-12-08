/*
  Warnings:

  - Added the required column `validFrom` to the `Times` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Times" ADD COLUMN "validFrom" TIMESTAMP(3) NOT NULL DEFAULT NOW();
ALTER TABLE "Times" ADD COLUMN "validUntil" TIMESTAMP(3);

ALTER TABLE "Times" ALTER COLUMN "validFrom" DROP DEFAULT;


api/prisma/migrations/20261204125949_add_valid_from_until_to_times/migration.sql
api/package.json
api/package-lock.json
