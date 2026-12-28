import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react-router')) return 'router';
          if (id.includes('node_modules/lucide-react')) return 'icons';
          if (id.includes('node_modules/react')) return 'react';
          if (id.includes('/features/resources/')) return 'resources';
          if (id.includes('/features/performance/')) return 'performance';
          if (id.includes('/features/assessments/')) return 'assessments';
          if (id.includes('/features/tasks/')) return 'tasks';
          if (id.includes('/features/syllabus/')) return 'syllabus';
          if (id.includes('/features/intelligence/')) return 'intelligence';
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
