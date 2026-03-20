import { google } from "googleapis";
import { getEnv, requireGoogleEnv } from "../config/env";
import { HttpError } from "../utils/httpError";
import { prisma } from "./prisma";
import { PlantType } from "@prisma/client";

// Импорт растений из Google Sheets
export async function importPlantsFromSheets(input: {
  managerUserId: number;
  spreadsheetId?: string;
  range?: string;
}) {
  const manager = await prisma.user.findUnique({
    where: { id: input.managerUserId },
    select: { googleRefreshToken: true, role: { select: { name: true } } },
  });

  if (!manager || manager.role?.name !== "MANAGER") {
    throw new HttpError(403, "Only managers can import plants");
  }

  if (!manager.googleRefreshToken) {
    throw new HttpError(400, "Manager has not connected Google OAuth");
  }

  const env = getEnv(process.env);
  requireGoogleEnv(env);

  const oauth2Client = new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID!,
    env.GOOGLE_CLIENT_SECRET!,
    env.GOOGLE_REDIRECT_URI!
  );
  oauth2Client.setCredentials({ refresh_token: manager.googleRefreshToken });

  const sheets = google.sheets({ version: "v4", auth: oauth2Client });

  const spreadsheetId = input.spreadsheetId ?? env.GOOGLE_SHEETS_ID;
  const range = input.range ?? "Plants!A:F"; // ожидаем колонки: вид, тип, угроза, время, широта, долгота, зона

  try {
    const resp = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range,
    });

    const rows = resp.data.values ?? [];
    if (rows.length === 0) return { imported: 0, errors: [] };

    // Пропускаем заголовок
    const dataRows = rows.slice(1);
    let imported = 0;
    const errors: string[] = [];

    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i];
      try {
        const [species, typeStr, isEndangeredStr, detectedAtStr, latitudeStr, longitudeStr, zoneName] = row;

        // Определяем тип растения
        let type: PlantType;
        const typeLower = typeStr?.toLowerCase() || "";
        if (typeLower.includes("трава") || typeLower === "grass") type = PlantType.GRASS;
        else if (typeLower.includes("куст") || typeLower === "shrub") type = PlantType.SHRUB;
        else if (typeLower.includes("дерев") || typeLower === "tree") type = PlantType.TREE;
        else type = PlantType.GRASS;

        const isEndangered = isEndangeredStr?.toLowerCase() === "true" || isEndangeredStr === "1" || isEndangeredStr === "да";
        const detectedAt = new Date(detectedAtStr);
        const latitude = parseFloat(latitudeStr);
        const longitude = parseFloat(longitudeStr);

        // Находим зону по имени
        const zone = await prisma.zone.findFirst({
          where: { name: zoneName },
        });

        if (!zone) {
          errors.push(`Row ${i + 2}: Zone "${zoneName}" not found`);
          continue;
        }

        await prisma.plant.create({
          data: {
            species,
            type,
            isEndangered,
            detectedAt,
            latitude,
            longitude,
            zoneId: zone.id,
          },
        });

        imported++;
      } catch (e) {
        errors.push(`Row ${i + 2}: ${e instanceof Error ? e.message : "Unknown error"}`);
      }
    }

    return { imported, errors };
  } catch (e) {
    throw new HttpError(400, "Failed to import plants from Google Sheets", e);
  }
}