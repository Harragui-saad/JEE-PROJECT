export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';

export interface EventRequest {
  title: string;
  description?: string | null;
  venue: string;
  startsAt: string; // ISO-8601 Instant
  price: number;
  capacity: number;
}

export interface EventResponse {
  id: number;
  title: string;
  description: string | null;
  venue: string;
  startsAt: string;
  price: number;
  capacity: number;
  status: EventStatus;
  createdAt: string;
}
