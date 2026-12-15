import { HttpContextToken } from '@angular/common/http';

/**
 * When set to true on an HttpContext, the global error interceptor skips showing
 * an automatic toast notification (useful for background health probes or form-handled errors).
 */
export const SKIP_GLOBAL_ERROR_TOAST = new HttpContextToken<boolean>(() => false);
