import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { initSentry, withSentryErrorBoundary } from '@/lib/sentry';
import { initAnalytics } from '@/lib/analytics';
import { router } from '@/app/router';
import { initSync } from '@/lib/sync';
import '@/styles/globals.css';

initSentry();
initAnalytics();
initSync();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {withSentryErrorBoundary(<RouterProvider router={router} />)}
  </StrictMode>,
);
