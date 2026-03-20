/**
 * DTO (данные запроса/ответа) — единая точка типов для контроллеров и сервисов.
 * В реальном проекте обычно сюда выносят и Zod-схемы, и TS-типы для фронта/клиента.
 */

// ========== Zone DTO ==========
export type PolygonPointDto = { lat: number; lng: number };

export type CreateZoneDto = {
  name: string;
  polygon: PolygonPointDto[];
};

export type ZoneResponseDto = {
  id: number;
  name: string;
  polygon: PolygonPointDto[];
  createdAt: Date;
};

// ========== Plant DTO ==========
export type PlantTypeDto = "GRASS" | "SHRUB" | "TREE";

export type CreatePlantDto = {
  species: string;        // вид растения
  type: PlantTypeDto;     // тип (трава, кустарник, дерево)
  isEndangered: boolean;  // опасность уничтожения
  detectedAt: string;     // время обнаружения (ISO datetime)
  latitude: number;       // GPS широта
  longitude: number;      // GPS долгота
  zoneId: number;         // ID зоны
};

export type PlantResponseDto = {
  id: number;
  species: string;
  type: PlantTypeDto;
  isEndangered: boolean;
  detectedAt: Date;
  latitude: number;
  longitude: number;
  zoneId: number;
  zone?: {
    id: number;
    name: string;
  };
  createdAt: Date;
  updatedAt: Date;
};

export type ListPlantsQueryDto = {
  zoneId?: number;
  fromDate?: string;  // ISO datetime
  toDate?: string;    // ISO datetime
};

export type ImportPlantsDto = {
  spreadsheetId?: string;  // опционально, если не указан, берется из env
  range?: string;          // опционально, если не указан, берется из env
};

// ========== Report DTO ==========
export type TimeSlot = "08:00-12:00" | "12:00-16:00" | "16:00-20:00";
export type PlantTypeKey = "grass" | "shrub" | "tree";

export type SlotDataDto = {
  total: number;
  endangered: number;
};

export type DailyReportDataDto = {
  date: string;
  slots: Record<TimeSlot, Record<PlantTypeKey, SlotDataDto>>;
};

export type GenerateReportDto = {
  fromDate: string;   // ISO datetime (изменено с fromAt на fromDate)
  toDate: string;     // ISO datetime (изменено с toAt на toDate)
  zoneIds?: number[]; // опционально, если не указаны - все зоны
};

export type GenerateReportResponseDto = {
  report: {
    id: number;
    createdAt: Date;
    fromAt: Date;
    toAt: Date;
    zoneIds: number[];
    googleDocUrl: string;
    googleDocId: string;
    summary: string;
  };
  data: DailyReportDataDto[];
  zones: { id: number; name: string }[];
};

// ========== Shift DTO (оставляем как есть) ==========
export type CreateShiftDto = {
  zoneId: number;
  employeeId: number;
  date?: string; // YYYY-MM-DD
  time?: string; // HH:mm
  startAt?: string; // ISO
  endAt?: string; // ISO
  durationMinutes?: number;
  timezone?: string;
};

export type ShiftResponseDto = {
  id: number;
  zoneId: number;
  employeeId: number;
  createdById: number;
  startAt: Date;
  endAt: Date;
  googleEventId: string | null;
  zone?: {
    id: number;
    name: string;
  };
  employee?: {
    id: number;
    username: string;
  };
};

// ========== Observation DTO (оставляем для обратной совместимости) ==========
export type SyncObservationsDto = {
  // Пустой объект, так как синхронизация использует токен менеджера
};

// ========== Role DTO ==========
export type PendingUserDto = {
  id: number;
  username: string;
  email: string | null;
  name: string | null;
  createdAt: Date;
};

export type ConfirmEmployeeDto = {
  userId: number;
};

// ========== Auth DTO ==========
export type RegisterDto = {
  username: string;
  email?: string;
  name?: string;
  password: string;
};

export type LoginDto = {
  login: string;  // username or email
  password: string;
};

export type AuthResponseDto = {
  token: string;
  user: {
    id: number;
    username: string;
    roleName: string | null;
  };
};

export type RegisterResponseDto = {
  id: number;
  username: string;
  roleName: string | null;
  message: string;
};

export type GoogleOAuthStartDto = {
  // пустой
};

export type GoogleOAuthCallbackDto = {
  code: string;
};

// ========== Helper types ==========
export type PaginationDto = {
  page?: number;
  limit?: number;
};

export type DateRangeDto = {
  fromDate?: string;
  toDate?: string;
};