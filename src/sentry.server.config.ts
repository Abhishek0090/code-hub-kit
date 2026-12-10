import * as Sentry from "@sentry/nextjs";
import { sentryDsn, sentryOptions } from "@/lib/monitoring";

if (sentryDsn()) Sentry.init(sentryOptions());
