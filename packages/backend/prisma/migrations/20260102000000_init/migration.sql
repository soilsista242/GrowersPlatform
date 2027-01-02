-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "whatsappPref" BOOLEAN NOT NULL DEFAULT false,
    "ageRange" TEXT,
    "role" TEXT NOT NULL DEFAULT 'farmer',
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Farm" (
    "id" UUID NOT NULL,
    "farmerId" UUID NOT NULL,
    "farmName" TEXT,
    "island" TEXT,
    "settlement" TEXT,
    "producerType" TEXT,
    "landAccess" TEXT,
    "boundaryGeojson" JSONB,
    "totalAcres" DOUBLE PRECISION,
    "totalSqFt" DOUBLE PRECISION,
    "estimatedSize" BOOLEAN NOT NULL DEFAULT false,
    "centerLat" DOUBLE PRECISION,
    "centerLng" DOUBLE PRECISION,
    "mapped" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Farm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Goal" (
    "id" UUID NOT NULL,
    "farmId" UUID NOT NULL,
    "type" TEXT,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Resource" (
    "id" UUID NOT NULL,
    "farmId" UUID NOT NULL,
    "waterSource" TEXT,
    "waterReliability" TEXT,
    "waterStorage" TEXT,
    "electricity" BOOLEAN,
    "soilConditions" TEXT,
    "soilTestPdfKey" TEXT,
    "landPrepMethod" TEXT,
    "equipmentAccess" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Resource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Challenge" (
    "id" UUID NOT NULL,
    "farmId" UUID NOT NULL,
    "constraint" TEXT,
    "urgentNeed" TEXT,
    "barrier" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Challenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductionStatus" (
    "id" UUID NOT NULL,
    "farmId" UUID NOT NULL,
    "status" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductionStatus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LandUseArea" (
    "id" UUID NOT NULL,
    "farmId" UUID NOT NULL,
    "type" TEXT,
    "areaSqFt" DOUBLE PRECISION,
    "geojson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LandUseArea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FarmFeature" (
    "id" UUID NOT NULL,
    "farmId" UUID NOT NULL,
    "type" TEXT,
    "subType" TEXT,
    "location" JSONB,
    "description" TEXT,
    "status" TEXT DEFAULT 'farmer_reported',
    "photoUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FarmFeature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FarmPhoto" (
    "id" UUID NOT NULL,
    "farmId" UUID NOT NULL,
    "s3Key" TEXT,
    "url" TEXT,
    "caption" TEXT,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FarmPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Feedback" (
    "id" UUID NOT NULL,
    "farmId" UUID NOT NULL,
    "overviewUsefulness" INTEGER,
    "mostUseful" TEXT,
    "unclear" TEXT,
    "incorrect" TEXT,
    "missing" TEXT,
    "top3Features" JSONB,
    "interestedInTrials" BOOLEAN,
    "trainingWanted" TEXT,
    "trainingFormat" TEXT,
    "willingToPay" BOOLEAN,
    "priceRange" TEXT,
    "paymentValueExplanation" TEXT,
    "anonymizedReportingOptIn" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FollowUp" (
    "id" UUID NOT NULL,
    "farmId" UUID NOT NULL,
    "staffId" UUID NOT NULL,
    "nextAction" TEXT,
    "status" TEXT DEFAULT 'pending',
    "notes" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FollowUp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Resource_farmId_key" ON "Resource"("farmId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductionStatus_farmId_key" ON "ProductionStatus"("farmId");

-- CreateIndex
CREATE UNIQUE INDEX "FarmPhoto_farmId_key" ON "FarmPhoto"("farmId");

-- CreateIndex
CREATE UNIQUE INDEX "Feedback_farmId_key" ON "Feedback"("farmId");

-- CreateIndex
CREATE UNIQUE INDEX "FollowUp_farmId_staffId_key" ON "FollowUp"("farmId", "staffId");

-- AddForeignKey
ALTER TABLE "Farm" ADD CONSTRAINT "Farm_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Goal" ADD CONSTRAINT "Goal_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resource" ADD CONSTRAINT "Resource_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductionStatus" ADD CONSTRAINT "ProductionStatus_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LandUseArea" ADD CONSTRAINT "LandUseArea_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FarmFeature" ADD CONSTRAINT "FarmFeature_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FarmPhoto" ADD CONSTRAINT "FarmPhoto_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Feedback" ADD CONSTRAINT "Feedback_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FollowUp" ADD CONSTRAINT "FollowUp_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FollowUp" ADD CONSTRAINT "FollowUp_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
