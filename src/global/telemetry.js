// Telemetría anti-CORS: reporta cada intento de envío al backend del tracker
// aunque el POST normal (sendToCRMTracker) muera por bloqueo de CORS/red.
// Usa navigator.sendBeacon con Content-Type text/plain para evitar el preflight de CORS.

// Misma base de API y mismo default que src/global/api.jsx
const API_URL = import.meta.env.VITE_CRM_API_URL || 'http://localhost:4000/api/v1'
const TELEMETRY_URL = `${API_URL}/telemetry/form-submission`

/**
 * Reporta el resultado del envío al tracker con datos mínimos (sin PII).
 * Nunca lanza excepción: la telemetría jamás debe romper el flujo de submit.
 * El tracker solo acepta stage received|validated|saved|rejected|error y status ok|rejected|error.
 * @param {Object} params
 * @param {'saved'|'error'} params.stage
 * @param {'ok'|'error'} params.status
 * @param {string} [params.sucursalRaw]
 */
export const reportSubmission = (params = {}) => {
  try {
    const body = {
      formType: 'solicitud',
      stage: params.stage,
      status: params.status,
      sucursalRaw: params.sucursalRaw,
      clientTimestamp: new Date().toISOString(),
    }

    const blob = new Blob([JSON.stringify(body)], { type: 'text/plain' })

    // text/plain evita el preflight OPTIONS de CORS: el beacon llega
    // aunque el backend no tenga habilitado el origen para el POST normal
    const sent = typeof navigator.sendBeacon === 'function' && navigator.sendBeacon(TELEMETRY_URL, blob)

    if (!sent) {
      // Fallback: fetch con keepalive + no-cors (best-effort, sin esperar respuesta)
      fetch(TELEMETRY_URL, {
        method: 'POST',
        body: JSON.stringify(body),
        headers: { 'Content-Type': 'text/plain' },
        keepalive: true,
        mode: 'no-cors',
      }).catch(() => {
        // silencioso: la telemetría es best-effort
      })
    }
  } catch {
    // silencioso: la telemetría nunca debe romper el submit
  }
}
