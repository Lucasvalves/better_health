/*
  Warnings:

  - Added the required column `endDate` to the `Times` table without a default value. This is not possible if the table is not empty.
  - Added the required column `startDate` to the `Times` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
-- Adiciona colunas com DEFAULT para linhas existentes
ALTER TABLE "Times" ADD COLUMN "startDate" TIMESTAMP(3) NOT NULL DEFAULT NOW();
ALTER TABLE "Times" ADD COLUMN "endDate" TIMESTAMP(3) NOT NULL DEFAULT NOW() + INTERVAL '1 day';

-- Remove o default depois (opcional, Prisma não usa defaults de coluna)
ALTER TABLE "Times" ALTER COLUMN "startDate" DROP DEFAULT;
ALTER TABLE "Times" ALTER COLUMN "endDate" DROP DEFAULT;
