-- CreateEnum
CREATE TYPE "EventVisibility" AS ENUM ('PUBLIC', 'PRIVATE');

-- CreateEnum
CREATE TYPE "EventTemplateKind" AS ENUM ('GAME_JAM', 'HACKATHON', 'CASE_CHAMPIONSHIP', 'DESIGN_SPRINT');

-- CreateEnum
CREATE TYPE "EventJudgeAssignmentStatus" AS ENUM ('ACTIVE', 'REMOVED_CONFLICT');

-- AlterTable
ALTER TABLE "Event"
ADD COLUMN "visibility" "EventVisibility" NOT NULL DEFAULT 'PUBLIC',
ADD COLUMN "templateKind" "EventTemplateKind" NOT NULL DEFAULT 'HACKATHON',
ADD COLUMN "inviteCodeHash" TEXT,
ADD COLUMN "allowedEmailDomains" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "publishedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "EventTrack" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "sponsorTitle" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventTrack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventStage" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "requiresSubmission" BOOLEAN NOT NULL DEFAULT false,
    "visibleToParticipants" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventJudgeAssignment" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "judgeId" TEXT NOT NULL,
    "trackId" TEXT,
    "status" "EventJudgeAssignmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "note" TEXT,
    "conflictSnapshot" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventJudgeAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EventTrack_eventId_slug_key" ON "EventTrack"("eventId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "EventStage_eventId_slug_key" ON "EventStage"("eventId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "EventJudgeAssignment_eventId_judgeId_key" ON "EventJudgeAssignment"("eventId", "judgeId");

-- AddForeignKey
ALTER TABLE "EventTrack" ADD CONSTRAINT "EventTrack_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventStage" ADD CONSTRAINT "EventStage_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventJudgeAssignment" ADD CONSTRAINT "EventJudgeAssignment_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventJudgeAssignment" ADD CONSTRAINT "EventJudgeAssignment_judgeId_fkey" FOREIGN KEY ("judgeId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventJudgeAssignment" ADD CONSTRAINT "EventJudgeAssignment_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "EventTrack"("id") ON DELETE SET NULL ON UPDATE CASCADE;
