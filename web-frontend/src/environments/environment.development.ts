export const environment = {
  production: false,
  /**
   * Uses proxy.conf.json during `ng serve` to forward /customer-service, /event-service,
   * /booking-service, and /actuator to http://localhost:8080 (api-gateway).
   */
  gatewayBaseUrl: '',
};
