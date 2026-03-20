import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { requireRole } from "../middlewares/role.middleware";
import { generateReportHandler } from "../controllers/reports.controller";

export const reportsRouter = Router();

// Генерация отчета о растениях
reportsRouter.post("/generate", authMiddleware, requireRole(["MANAGER"]), ...generateReportHandler);

// Можно добавить эндпоинт для получения списка отчетов
reportsRouter.get("/", authMiddleware, requireRole(["MANAGER"]), ...listReportsHandler);