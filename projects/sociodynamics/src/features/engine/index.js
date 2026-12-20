import { createMockBackend } from './mockBackend';
import { createApiBackend } from './apiBackend';

/**
 * Selects the FastAPI backend when VITE_USE_FASTAPI=true (or VITE_API_BASE_URL is set),
 * otherwise falls back to the deterministic in-browser mock engine.
 */
export function createBackend() {
  const useFastApi =
    import.meta.env.VITE_USE_FASTAPI === 'true' || Boolean(import.meta.env.VITE_API_BASE_URL);
  if (useFastApi) {
    return createApiBackend(import.meta.env.VITE_API_BASE_URL || '');
  }
  return createMockBackend();
}
