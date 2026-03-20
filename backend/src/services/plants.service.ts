import { prisma } from "./prisma";
import { PlantType } from "@prisma/client";
import { HttpError } from "../utils/httpError";

export async function createPlant(input: {
  species: string;
  type: PlantType;
  isEndangered: boolean;
  detectedAt: Date;
  latitude: number;
  longitude: number;
  zoneId: number;
}) {
  const zone = await prisma.zone.findUnique({
    where: { id: input.zoneId },
  });

  if (!zone) {
    throw new HttpError(404, "Zone not found");
  }

  const plant = await prisma.plant.create({
    data: {
      species: input.species,
      type: input.type,
      isEndangered: input.isEndangered,
      detectedAt: input.detectedAt,
      latitude: input.latitude,
      longitude: input.longitude,
      zoneId: input.zoneId,
    },
  });

  return plant;
}

export async function listPlants(input: {
  zoneId?: number;
  fromDate?: Date;
  toDate?: Date;
}) {
  const where: any = {};

  if (input.zoneId) {
    where.zoneId = input.zoneId;
  }

  if (input.fromDate || input.toDate) {
    where.detectedAt = {};
    if (input.fromDate) where.detectedAt.gte = input.fromDate;
    if (input.toDate) where.detectedAt.lte = input.toDate;
  }

  return prisma.plant.findMany({
    where,
    orderBy: { detectedAt: "desc" },
    include: {
      zone: {
        select: { id: true, name: true },
      },
    },
  });
}