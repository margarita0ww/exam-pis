import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { requireRole } from "../middlewares/role.middleware";
import { 
  createPlantHandler, 
  listPlantsHandler, 
  importPlantsHandler 
} from "../controllers/plants.controller";

export const plantsRouter = Router();

// Создание нового растения (только сотрудники и менеджеры)
plantsRouter.post("/", authMiddleware, requireRole(["EMPLOYEE", "MANAGER"]), ...createPlantHandler);

// Получение списка растений с фильтрацией (все авторизованные пользователи)
plantsRouter.get("/", authMiddleware, ...listPlantsHandler);

// Импорт растений из Google Sheets (только менеджеры)
plantsRouter.post("/import", authMiddleware, requireRole(["MANAGER"]), ...importPlantsHandler);