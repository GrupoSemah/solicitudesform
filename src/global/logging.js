const STORAGE_KEY = 'amd_form_logs_solicitud';
const LOG_TTL_MS = 24 * 60 * 60 * 1000;

// El panel (y el guardado de PII en localStorage) solo existe en desarrollo o con VITE_ENABLE_LOGS_VIEW=true
export const LOGS_VIEW_ENABLED = import.meta.env.DEV || import.meta.env.VITE_ENABLE_LOGS_VIEW === 'true';

// Elimina logs viejos con PII cuando el panel está deshabilitado
if (!LOGS_VIEW_ENABLED) {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('alma-solicitudes-logs');
  } catch {
    // localStorage no disponible
  }
}

function setLogs(logs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
}

// Lee los logs descartando (y limpiando) los que superan el TTL
export function getLogs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const logs = raw ? JSON.parse(raw) : [];
    const cutoff = Date.now() - LOG_TTL_MS;
    const fresh = logs.filter((l) => Date.parse(l.timestamp) > cutoff);
    if (fresh.length !== logs.length) setLogs(fresh);
    return fresh;
  } catch {
    return [];
  }
}

// Guarda al inicio del array (más reciente primero)
export function saveLog(log) {
  if (!LOGS_VIEW_ENABLED) return;
  const logs = getLogs();
  logs.unshift(log);
  setLogs(logs);
}

export function updateLog(id, updates) {
  const logs = getLogs();
  const idx = logs.findIndex((l) => l.id === id);
  if (idx !== -1) {
    logs[idx] = { ...logs[idx], ...updates };
    setLogs(logs);
  }
}

export function removeLog(id) {
  setLogs(getLogs().filter((l) => l.id !== id));
}

export function clearSuccessfulLogs() {
  setLogs(
    getLogs().filter(
      (l) => !(l.backendStatus === 'success' && l.emailjsStatus === 'success')
    )
  );
}
