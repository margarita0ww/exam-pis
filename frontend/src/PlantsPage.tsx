// src/pages/PlantsPage.tsx
import { useEffect, useState } from "react";
import { api } from "../services/api";
import { useAuthStore } from "../store/authStore";

type Zone = { id: number; name: string };
type Plant = {
  id: number;
  species: string;
  type: "GRASS" | "SHRUB" | "TREE";
  isEndangered: boolean;
  detectedAt: string;
  latitude: number;
  longitude: number;
  zoneId: number;
  zone?: { id: number; name: string };
  createdAt: string;
};

const plantTypeLabels = {
  GRASS: "трава",
  SHRUB: "кустарник",
  TREE: "дерево",
};

export function PlantsPage() {
  const { isManager, isEmployee } = useAuthStore();
  const [zones, setZones] = useState<Zone[]>([]);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Форма создания растения
  const [species, setSpecies] = useState("");
  const [type, setType] = useState<"GRASS" | "SHRUB" | "TREE">("GRASS");
  const [isEndangered, setIsEndangered] = useState(false);
  const [detectedAt, setDetectedAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [zoneId, setZoneId] = useState<number | null>(null);

  // Фильтры
  const [filterZoneId, setFilterZoneId] = useState<number | undefined>();
  const [filterFromDate, setFilterFromDate] = useState("");
  const [filterToDate, setFilterToDate] = useState("");

  useEffect(() => {
    loadZones();
    loadPlants();
  }, []);

  async function loadZones() {
    try {
      const { data } = await api.get<Zone[]>("/zones");
      setZones(data);
      if (data.length > 0 && !zoneId) setZoneId(data[0].id);
    } catch (err) {
      console.error("Failed to load zones", err);
    }
  }

  async function loadPlants() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterZoneId) params.append("zoneId", filterZoneId.toString());
      if (filterFromDate) params.append("fromDate", new Date(filterFromDate).toISOString());
      if (filterToDate) params.append("toDate", new Date(filterToDate).toISOString());

      const { data } = await api.get<Plant[]>(`/plants?${params.toString()}`);
      setPlants(data);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to load plants");
    } finally {
      setLoading(false);
    }
  }

  async function createPlant() {
    if (!species || !latitude || !longitude || !zoneId) {
      setError("Please fill all required fields");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await api.post("/plants", {
        species,
        type,
        isEndangered,
        detectedAt: new Date(detectedAt).toISOString(),
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        zoneId,
      });

      // Reset form
      setSpecies("");
      setType("GRASS");
      setIsEndangered(false);
      setLatitude("");
      setLongitude("");
      setDetectedAt(new Date().toISOString().slice(0, 16));
      
      await loadPlants();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to create plant");
    } finally {
      setLoading(false);
    }
  }

  function getCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toString());
        setLongitude(position.coords.longitude.toString());
      },
      (err) => {
        setError(`Failed to get location: ${err.message}`);
      }
    );
  }

  const canCreate = isManager || isEmployee;

  return (
    <div style={{ maxWidth: 1200, margin: "24px auto", padding: 16 }}>
      <h1>Растения</h1>

      {error && (
        <div style={{ color: "crimson", marginBottom: 12, padding: 12, background: "#ffe6e6", borderRadius: 4 }}>
          {error}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "400px 1fr", gap: 24 }}>
        {/* Форма добавления растения */}
        {canCreate && (
          <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 16 }}>Добавить растение</div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", marginBottom: 4 }}>Вид растения *</label>
              <input
                type="text"
                value={species}
                onChange={(e) => setSpecies(e.target.value)}
                style={{ width: "100%", padding: 8, border: "1px solid #ddd", borderRadius: 4 }}
                placeholder="например: Одуванчик"
              />
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", marginBottom: 4 }}>Тип *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                style={{ width: "100%", padding: 8, border: "1px solid #ddd", borderRadius: 4 }}
              >
                <option value="GRASS">Трава</option>
                <option value="SHRUB">Кустарник</option>
                <option value="TREE">Дерево</option>
              </select>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                  type="checkbox"
                  checked={isEndangered}
                  onChange={(e) => setIsEndangered(e.target.checked)}
                />
                <span>Существует опасность уничтожения</span>
              </label>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", marginBottom: 4 }}>Время обнаружения *</label>
              <input
                type="datetime-local"
                value={detectedAt}
                onChange={(e) => setDetectedAt(e.target.value)}
                style={{ width: "100%", padding: 8, border: "1px solid #ddd", borderRadius: 4 }}
              />
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", marginBottom: 4 }}>GPS координаты *</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <input
                  type="text"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="Широта"
                  style={{ padding: 8, border: "1px solid #ddd", borderRadius: 4 }}
                />
                <input
                  type="text"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="Долгота"
                  style={{ padding: 8, border: "1px solid #ddd", borderRadius: 4 }}
                />
              </div>
              <button
                onClick={getCurrentLocation}
                style={{ marginTop: 8, padding: "4px 8px", fontSize: 12 }}
              >
                📍 Текущее местоположение
              </button>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", marginBottom: 4 }}>Зона *</label>
              <select
                value={zoneId ?? ""}
                onChange={(e) => setZoneId(Number(e.target.value))}
                style={{ width: "100%", padding: 8, border: "1px solid #ddd", borderRadius: 4 }}
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={createPlant}
              disabled={loading}
              style={{
                width: "100%",
                padding: 12,
                backgroundColor: "#28a745",
                color: "white",
                border: "none",
                borderRadius: 4,
                cursor: loading ? "not-allowed" : "pointer",
                fontSize: 16,
              }}
            >
              {loading ? "Сохранение..." : "Сохранить растение"}
            </button>
          </div>
        )}

        {/* Список растений */}
        <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16 }}>
          <div style={{ fontWeight: 700, marginBottom: 16 }}>Список растений</div>

          {/* Фильтры */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
            <select
              value={filterZoneId ?? ""}
              onChange={(e) => setFilterZoneId(e.target.value ? Number(e.target.value) : undefined)}
              style={{ padding: 8, border: "1px solid #ddd", borderRadius: 4 }}
            >
              <option value="">Все зоны</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={filterFromDate}
              onChange={(e) => setFilterFromDate(e.target.value)}
              placeholder="Дата от"
              style={{ padding: 8, border: "1px solid #ddd", borderRadius: 4 }}
            />
            <input
              type="date"
              value={filterToDate}
              onChange={(e) => setFilterToDate(e.target.value)}
              placeholder="Дата до"
              style={{ padding: 8, border: "1px solid #ddd", borderRadius: 4 }}
            />
            <button
              onClick={loadPlants}
              style={{ padding: "8px 12px", gridColumn: "span 3" }}
            >
              Применить фильтры
            </button>
          </div>

          {loading ? (
            <div>Загрузка...</div>
          ) : plants.length === 0 ? (
            <div style={{ textAlign: "center", color: "#666", padding: 40 }}>
              Нет данных о растениях
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f2f2f2" }}>
                    <th style={{ padding: 8, border: "1px solid #ddd", textAlign: "left" }}>Вид</th>
                    <th style={{ padding: 8, border: "1px solid #ddd", textAlign: "left" }}>Тип</th>
                    <th style={{ padding: 8, border: "1px solid #ddd", textAlign: "left" }}>Угроза</th>
                    <th style={{ padding: 8, border: "1px solid #ddd", textAlign: "left" }}>Время</th>
                    <th style={{ padding: 8, border: "1px solid #ddd", textAlign: "left" }}>Координаты</th>
                    <th style={{ padding: 8, border: "1px solid #ddd", textAlign: "left" }}>Зона</th>
                  </tr>
                </thead>
                <tbody>
                  {plants.map((plant) => (
                    <tr key={plant.id}>
                      <td style={{ padding: 8, border: "1px solid #ddd" }}>{plant.species}</td>
                      <td style={{ padding: 8, border: "1px solid #ddd" }}>{plantTypeLabels[plant.type]}</td>
                      <td style={{ padding: 8, border: "1px solid #ddd", color: plant.isEndangered ? "crimson" : "green" }}>
                        {plant.isEndangered ? "Да" : "Нет"}
                      </td>
                      <td style={{ padding: 8, border: "1px solid #ddd" }}>
                        {new Date(plant.detectedAt).toLocaleString()}
                      </td>
                      <td style={{ padding: 8, border: "1px solid #ddd" }}>
                        {plant.latitude.toFixed(6)}, {plant.longitude.toFixed(6)}
                      </td>
                      <td style={{ padding: 8, border: "1px solid #ddd" }}>{plant.zone?.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}