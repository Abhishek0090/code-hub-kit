import * as Sentry from "@sentry/nextjs";
import { initAnalytics } from "@/lib/analytics";
import { sentryDsn, sentryOptions } from "@/lib/monitoring";

// Runs in the browser before the app starts. Both services stay off until their variables are set.
if (sentryDsn()) {
  Sentry.init({
    ...sentryOptions(),
    // Breadcrumbs of console output and clicked elements could hold pasted code and typed text, so keep only requests and navigation.
    integrations: (defaults) => [...defaults.filter((i) => i.name !== "Console" && i.name !== "Breadcrumbs"), Sentry.breadcrumbsIntegration({ dom: false })],
  });
}
initAnalytics();

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
