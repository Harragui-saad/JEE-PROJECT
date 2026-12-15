export type UserRole = 'GUEST' | 'CUSTOMER' | 'ADMIN';

export interface AuthSession {
  role: Exclude<UserRole, 'GUEST'>;
  displayName: string;
  email: string;
  customerId: number | null;
  token: string;
  authenticatedAt: string;
}
