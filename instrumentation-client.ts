const sentryClient = process.env.NEXT_PUBLIC_SENTRY_DSN
  ? import("@sentry/nextjs")
  : undefined;

if (sentryClient) {
  void sentryClient.then((Sentry) => Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    enabled: true,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    tracesSampleRate: process.env.NODE_ENV === "development" ? 1 : 0.1,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    },
    beforeSend(event) {
      if (event.request?.url) event.request.url = event.request.url.split(/[?#]/, 1)[0];
      if (event.request) {
        event.request.query_string = undefined;
        event.request.data = undefined;
        event.request.cookies = undefined;
      }
      event.user = undefined;
      return event;
    },
    beforeSendLog(log) {
      const attributes = Object.fromEntries(Object.entries(log.attributes ?? {}).filter(([key]) => key === "error_code" || key === "error_digest"));
      return { ...log, attributes };
    },
  })).catch(() => undefined);
}

export function onRouterTransitionStart(href: string, navigationType: string) {
  void sentryClient?.then((Sentry) => Sentry.captureRouterTransitionStart(href, navigationType));
}
