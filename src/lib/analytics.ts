import posthog from 'posthog-js';

const key = import.meta.env.VITE_POSTHOG_KEY;
const host = import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com';

export const analyticsEnabled = Boolean(key);

let initialized = false;

/** Initialize PostHog only when a project key is configured. */
export function initAnalytics(): void {
  if (!key || initialized) return;
  initialized = true;
  posthog.init(key, {
    api_host: host,
    autocapture: true,
    capture_pageview: true,
    persistence: 'localStorage',
    respect_dnt: true,
    // Privacy + free tier: no session replay, no person profiles for anonymous use.
    disable_session_recording: true,
    person_profiles: 'identified_only',
  });
  // SPA route changes don't reload the page; capture a pageview on history change.
  let lastPath = window.location.pathname;
  const onRouteChange = () => {
    if (window.location.pathname !== lastPath) {
      lastPath = window.location.pathname;
      posthog.capture('$pageview');
    }
  };
  window.addEventListener('popstate', onRouteChange);
  const originalPushState = window.history.pushState.bind(window.history);
  window.history.pushState = (...args: Parameters<History['pushState']>) => {
    originalPushState(...args);
    onRouteChange();
  };
  track('app_opened');
}

/** Capture an event; a no-op when PostHog is not configured. */
export function track(event: string, properties?: Record<string, unknown>): void {
  if (!analyticsEnabled || !initialized) return;
  posthog.capture(event, properties);
}
