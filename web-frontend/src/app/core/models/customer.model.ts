export interface CustomerRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
}

export interface CustomerResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  createdAt: string;
}

export interface WhoAmIResponse {
  service: string;
  port: string;
}

export interface ConfigDemoResponse {
  message: string;
}
