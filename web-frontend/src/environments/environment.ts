export const environment = {
  production: true,
  /**
   * Relative base path so API requests flow through the same origin (Nginx reverse proxy in Docker
   * or Angular dev-server proxy locally) directly to the API Gateway without browser CORS issues.
   */
  gatewayBaseUrl: '',
};
