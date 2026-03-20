import { Request, Response } from "express";
import { createPlant, listPlants } from "../services/plants.service";
import { importPlantsFromSheets } from "../services/googleSheets.service";
import { HttpError } from "../utils/httpError";

export const createPlantHandler = async (req: Request, res: Response) => {
  try {
    const { species, type, isEndangered, detectedAt, latitude, longitude, zoneId } = req.body;

    // Валидация
    if (!species || !type || !detectedAt || !latitude || !longitude || !zoneId) {
      throw new HttpError(400, "Missing required fields");
    }

    const plant = await createPlant({
      species,
      type,
      isEndangered: isEndangered ?? false,
      detectedAt: new Date(detectedAt),
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      zoneId: parseInt(zoneId),
    });

    res.status(201).json(plant);
  } catch (error) {
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
};

export const listPlantsHandler = async (req: Request, res: Response) => {
  try {
    const { zoneId, fromDate, toDate } = req.query;

    const plants = await listPlants({
      zoneId: zoneId ? parseInt(zoneId as string) : undefined,
      fromDate: fromDate ? new Date(fromDate as string) : undefined,
      toDate: toDate ? new Date(toDate as string) : undefined,
    });

    res.json(plants);
  } catch (error) {
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
};

export const importPlantsHandler = async (req: Request, res: Response) => {
  try {
    const { spreadsheetId, range } = req.body;
    const userId = (req as any).user?.userId; // предполагается, что authMiddleware добавляет user

    if (!userId) {
      throw new HttpError(401, "Unauthorized");
    }

    const result = await importPlantsFromSheets({
      managerUserId: userId,
      spreadsheetId,
      range,
    });

    res.json(result);
  } catch (error) {
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
};