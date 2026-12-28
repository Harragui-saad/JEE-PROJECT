export type UserRole = 'GUEST' | 'CUSTOMER' | 'ORGANIZER' | 'ADMIN';

export interface AuthSession {
  role: Exclude<UserRole, 'GUEST'>;
  displayName: string;
  email: string;
  customerId: number | null;
  /** The Keycloak access token: sent as 'Authorization: Bearer' to the gateway. */
  token: string;
  authenticatedAt: string;
}
