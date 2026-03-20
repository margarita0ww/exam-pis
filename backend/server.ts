import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { getEnv } from "./src/config/env";
import { apiRouter } from "./src/routes";
import { errorMiddleware } from "./src/middlewares/error.middleware";

dotenv.config();

// Validate critical env vars early
getEnv(process.env);

const env = getEnv(process.env);
const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(morgan("dev"));
app.use(express.json({ limit: "1mb" }));

// Health check endpoint
app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

// Опционально: добавить информацию о версии API
app.get("/api/version", (_req, res) => {
  res.json({
    version: "2.0.0",
    features: ["plants", "reports", "zones", "shifts"],
  });
});

app.use("/api", apiRouter);

app.use(errorMiddleware);

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend listening on http://localhost:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV ?? "development"}`);
  console.log(`Frontend URL: ${env.FRONTEND_URL}`);
  
  // Логируем, какие Google сервисы доступны
  const googleServices = [];
  if (env.GOOGLE_CLIENT_ID) googleServices.push("OAuth");
  if (env.GOOGLE_SHEETS_ID) googleServices.push("Sheets");
  if (env.GOOGLE_CALENDAR_ID) googleServices.push("Calendar");
  if (env.GOOGLE_DOCS_FOLDER_ID !== undefined) googleServices.push("Docs");
  
  if (googleServices.length > 0) {
    console.log(`Google services available: ${googleServices.join(", ")}`);
  } else {
    console.log("Google services: not configured");
  }
});