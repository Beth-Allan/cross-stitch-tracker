/*
  Kit up first: a mark Beth sets on a project she wants to kit ahead of the others. An addition
  only: every existing project starts unmarked, and the code already deployed runs beside it.
*/

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "kitUpFirst" BOOLEAN NOT NULL DEFAULT false;
