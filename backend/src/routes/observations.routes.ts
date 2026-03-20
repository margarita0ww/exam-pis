import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { requireRole } from "../middlewares/role.middleware";
import { syncObservationsHandler } from "../controllers/observations.controller";

export const observationsRouter = Router();

// Старый эндпоинт для синхронизации наблюдений (можно оставить для совместимости)
observationsRouter.post("/sync", authMiddleware, requireRole(["MANAGER"]), ...syncObservationsHandler);

// Можно добавить маршрут для получения наблюдений, если нужно
observationsRouter.get("/", authMiddleware, ...listObservationsHandler);