// Error reporting loads lazily after the app starts, sends no PII (SDK default), and stays off unless SENTRY_DSN is set at build time.
export function initSentry() {
  const dsn = process.env.SENTRY_DSN
  if (!dsn || ['localhost', '127.0.0.1'].includes(window.location.hostname)) return
  import('@sentry/browser').then((Sentry) => {
    Sentry.init({
      dsn,
      tracesSampleRate: 0,
    })
  })
}
