import { createElement, type ReactElement, type ReactNode } from 'react';
import * as Sentry from '@sentry/react';

const dsn = import.meta.env.VITE_SENTRY_DSN;

export const sentryEnabled = Boolean(dsn);

export function initSentry(): void {
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0.1,
    // No PII: SDK v11 replaced sendDefaultPii with dataCollection.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
    },
  });
}

function ErrorFallback(): ReactElement {
  return createElement(
    'div',
    {
      style: {
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f6f7f9',
        fontFamily:
          "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
        padding: '24px',
      },
    },
    createElement(
      'div',
      {
        style: {
          maxWidth: '420px',
          width: '100%',
          backgroundColor: '#ffffff',
          border: '1px solid #e3e6ee',
          borderRadius: '16px',
          padding: '32px',
          textAlign: 'center',
          boxShadow: '0 1px 3px rgba(23, 26, 38, 0.06)',
        },
      },
      createElement(
        'h1',
        {
          style: {
            margin: '0 0 8px',
            fontSize: '20px',
            fontWeight: 600,
            color: '#171a26',
          },
        },
        'Something went wrong',
      ),
      createElement(
        'p',
        {
          style: {
            margin: '0 0 24px',
            fontSize: '14px',
            lineHeight: 1.6,
            color: '#5b6172',
          },
        },
        'ILMORA hit an unexpected error. It has been reported automatically — reloading usually fixes it.',
      ),
      createElement(
        'button',
        {
          type: 'button',
          onClick: () => window.location.reload(),
          style: {
            backgroundColor: '#4e5aa8',
            color: '#ffffff',
            border: 'none',
            borderRadius: '8px',
            padding: '10px 20px',
            fontSize: '14px',
            fontWeight: 500,
            cursor: 'pointer',
            fontFamily: 'inherit',
          },
        },
        'Reload ILMORA',
      ),
    ),
  );
}

/** Wraps children in Sentry's ErrorBoundary only when a DSN is configured. */
export function withSentryErrorBoundary(children: ReactNode): ReactNode {
  if (!sentryEnabled) return children;
  return createElement(
    Sentry.ErrorBoundary,
    { fallback: () => ErrorFallback() },
    children,
  );
}
