import { PrismaClient } from "@prisma/client";

/**
 * PrismaClient должен быть singleton, чтобы не создавать лишние коннекты в dev.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (!globalForPrisma.prisma) {
  globalForPrisma.prisma = prisma;
}

model Plant {
  id                Int       @id @default(autoincrement())
  species           String    // вид растения
  type              PlantType // трава, кустарник, дерево
  isEndangered      Boolean   @default(false) // опасность уничтожения
  detectedAt        DateTime  @map("detected_at") // время обнаружения
  latitude          Float     // GPS широта
  longitude         Float     // GPS долгота
  zoneId            Int       @map("zone_id")
  createdAt         DateTime  @default(now()) @map("created_at")
  updatedAt         DateTime  @updatedAt @map("updated_at")
  
  zone              Zone      @relation(fields: [zoneId], references: [id], onDelete: Cascade)
  
  @@map("plants")
}

enum PlantType {
  GRASS     // трава
  SHRUB     // кустарник
  TREE      // дерево
}
