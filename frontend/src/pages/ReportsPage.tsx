import { useEffect, useState } from "react";
import { api } from "../services/api";

type Zone = { id: number; name: string };

type ReportResponse = {
  report: {
    id: number;
    googleDocUrl: string | null;
    googleDocId: string | null;
    fromAt: string;
    toAt: string;
    summary: string;
  };
  data: DailyReportData[];
  zones: Zone[];
};

type SlotData = {
  total: number;
  endangered: number;
};

type DailyReportData = {
  date: string;
  slots: {
    "08:00-12:00": {
      grass: SlotData;
      shrub: SlotData;
      tree: SlotData;
    };
    "12:00-16:00": {
      grass: SlotData;
      shrub: SlotData;
      tree: SlotData;
    };
    "16:00-20:00": {
      grass: SlotData;
      shrub: SlotData;
      tree: SlotData;
    };
  };
};

function toDateInputValue(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function ReportsPage() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [selectedZoneIds, setSelectedZoneIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(true);

  const [fromDate, setFromDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return toDateInputValue(d);
  });
  const [toDate, setToDate] = useState<string>(() => toDateInputValue(new Date()));

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reportData, setReportData] = useState<ReportResponse | null>(null);
  
  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState<{ imported: number; errors: string[] } | null>(null);

  useEffect(() => {
    api
      .get<Zone[]>("/zones")
      .then(({ data }) => {
        setZones(data);
        // По умолчанию выбираем все зоны
        setSelectedZoneIds(data.map(z => z.id));
      })
      .catch(() => {});
  }, []);

  function toggleSelectAll() {
    if (selectAll) {
      setSelectedZoneIds([]);
    } else {
      setSelectedZoneIds(zones.map(z => z.id));
    }
    setSelectAll(!selectAll);
  }

  function toggleZone(id: number) {
    setSelectedZoneIds(prev => {
      const newSet = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      setSelectAll(newSet.length === zones.length);
      return newSet;
    });
  }

  async function generateReport() {
    if (selectedZoneIds.length === 0) {
      setError("Please select at least one zone");
      return;
    }

    setLoading(true);
    setError(null);
    setReportData(null);
    
    try {
      const result = await api.post<ReportResponse>("/reports/generate", {
        fromDate: new Date(fromDate).toISOString(),
        toDate: new Date(toDate).toISOString(),
        zoneIds: selectedZoneIds,
      });
      setReportData(result.data);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? e?.message ?? "Generate report failed");
    } finally {
      setLoading(false);
    }
  }

  async function importPlants() {
    setImportLoading(true);
    setImportResult(null);
    try {
      const res = await api.post<{ imported: number; errors: string[] }>("/plants/import", {});
      setImportResult(res.data);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? e?.message ?? "Import failed");
    } finally {
      setImportLoading(false);
    }
  }

  function renderTable(data: DailyReportData[]) {
    const timeSlots = ["08:00-12:00", "12:00-16:00", "16:00-20:00"] as const;
    const plantTypes = [
      { key: "grass" as const, label: "трава" },
      { key: "shrub" as const, label: "кустарник" },
      { key: "tree" as const, label: "дерево" },
    ];

    return (
      <div style={{ overflowX: "auto", marginTop: 16 }}>
        <style>
          {`
            .report-table {
              border-collapse: collapse;
              width: 100%;
              font-size: 14px;
            }
            .report-table th, .report-table td {
              border: 1px solid #ddd;
              padding: 8px;
              text-align: center;
              vertical-align: top;
            }
            .report-table th {
              background-color: #f2f2f2;
              font-weight: bold;
            }
            .date-col {
              background-color: #e6f3ff;
              font-weight: bold;
              position: sticky;
              left: 0;
              background-color: #e6f3ff;
            }
            .slot-header {
              background-color: #d9ead3;
            }
            .type-header {
              background-color: #fff2cc;
            }
            .sub-header {
              background-color: #fce5cd;
              font-size: 12px;
            }
          `}
        </style>
        <table className="report-table">
          <thead>
            <tr>
              <th rowSpan={3} style={{ verticalAlign: "middle" }}>Дата</th>
              {timeSlots.map(slot => (
                <th key={slot} colSpan={6} className="slot-header">{slot}</th>
              ))}
            </tr>
            <tr>
              {timeSlots.map(() => (
                <>
                  <th colSpan={2} className="type-header">трава</th>
                  <th colSpan={2} className="type-header">кустарник</th>
                  <th colSpan={2} className="type-header">дерево</th>
                </>
              ))}
            </tr>
            <tr>
              {timeSlots.map(() => (
                <>
                  <th className="sub-header">всего</th>
                  <th className="sub-header">под угрозой</th>
                  <th className="sub-header">всего</th>
                  <th className="sub-header">под угрозой</th>
                  <th className="sub-header">всего</th>
                  <th className="sub-header">под угрозой</th>
                </>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map(day => (
              <tr key={day.date}>
                <td className="date-col">{day.date}</td>
                {timeSlots.map(slot => (
                  <>
                    <td>{day.slots[slot].grass.total}</td>
                    <td>{day.slots[slot].grass.endangered}</td>
                    <td>{day.slots[slot].shrub.total}</td>
                    <td>{day.slots[slot].shrub.endangered}</td>
                    <td>{day.slots[slot].tree.total}</td>
                    <td>{day.slots[slot].tree.endangered}</td>
                  </>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1200, margin: "24px auto", padding: 16 }}>
      <h1>Отчеты по растениям</h1>

      {error && (
        <div style={{ color: "crimson", marginBottom: 12, padding: 12, background: "#ffe6e6", borderRadius: 4 }}>
          {error}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 24 }}>
        {/* Левая панель - настройки */}
        <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16 }}>
          <div style={{ fontWeight: 700, marginBottom: 16 }}>Параметры отчета</div>

          {/* Импорт растений */}
          <div style={{ marginBottom: 24, paddingBottom: 16, borderBottom: "1px solid #eee" }}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Импорт данных</div>
            <button
              onClick={importPlants}
              disabled={importLoading}
              style={{ width: "100%", padding: "10px 14px", marginBottom: 8 }}
            >
              {importLoading ? "Импорт..." : "Импортировать растения из Google Sheets"}
            </button>
            {importResult && (
              <div style={{ fontSize: 12, color: "#555" }}>
                Импортировано: {importResult.imported}
                {importResult.errors.length > 0 && (
                  <details style={{ marginTop: 4 }}>
                    <summary style={{ cursor: "pointer", color: "#crimson" }}>
                      Ошибки: {importResult.errors.length}
                    </summary>
                    <ul style={{ marginTop: 4, paddingLeft: 20 }}>
                      {importResult.errors.slice(0, 5).map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                      {importResult.errors.length > 5 && (
                        <li>...и еще {importResult.errors.length - 5} ошибок</li>
                      )}
                    </ul>
                  </details>
                )}
              </div>
            )}
          </div>

          {/* Период */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>Дата начала</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              style={{ width: "100%", padding: 8, border: "1px solid #ddd", borderRadius: 4 }}
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>Дата окончания</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              style={{ width: "100%", padding: 8, border: "1px solid #ddd", borderRadius: 4 }}
            />
          </div>

          {/* Выбор зон */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Зоны</div>
            <label style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
              <input
                type="checkbox"
                checked={selectAll}
                onChange={toggleSelectAll}
              />
              <span style={{ fontWeight: 500 }}>Выбрать все</span>
            </label>
            <div style={{ maxHeight: 250, overflow: "auto", border: "1px solid #eee", borderRadius: 4, padding: 8 }}>
              {zones.map((z) => (
                <label key={z.id} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
                  <input
                    type="checkbox"
                    checked={selectedZoneIds.includes(z.id)}
                    onChange={() => toggleZone(z.id)}
                  />
                  <span>{z.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Кнопка генерации */}
          <button
            onClick={generateReport}
            disabled={loading || selectedZoneIds.length === 0}
            style={{
              width: "100%",
              padding: "12px",
              backgroundColor: "#007bff",
              color: "white",
              border: "none",
              borderRadius: 4,
              cursor: loading || selectedZoneIds.length === 0 ? "not-allowed" : "pointer",
              fontSize: 16,
              fontWeight: 600,
            }}
          >
            {loading ? "Генерация отчета..." : "Сформировать отчет"}
          </button>
        </div>

        {/* Правая панель - результат */}
        <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16 }}>
          <div style={{ fontWeight: 700, marginBottom: 16 }}>Результат</div>
          
          {reportData ? (
            <div>
              <div style={{ marginBottom: 16, padding: 12, background: "#f0f8ff", borderRadius: 4 }}>
                <div>
                  <strong>Период:</strong> {new Date(reportData.report.fromAt).toLocaleDateString()} - {new Date(reportData.report.toAt).toLocaleDateString()}
                </div>
                <div>
                  <strong>Зоны:</strong> {reportData.zones.map(z => z.name).join(", ")}
                </div>
                {reportData.report.googleDocUrl && (
                  <div style={{ marginTop: 8 }}>
                    <a
                      href={reportData.report.googleDocUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: "#007bff", textDecoration: "none" }}
                    >
                      📄 Открыть отчет в Google Docs
                    </a>
                  </div>
                )}
              </div>
              
              {reportData.data.length === 0 ? (
                <div style={{ textAlign: "center", color: "#666", padding: 40 }}>
                  Нет данных за выбранный период
                </div>
              ) : (
                renderTable(reportData.data)
              )}
            </div>
          ) : (
            <div style={{ textAlign: "center", color: "#666", padding: 40 }}>
              {loading ? "Загрузка..." : "Выберите период и зоны, затем нажмите 'Сформировать отчет'"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}