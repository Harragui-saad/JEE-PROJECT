export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';

export interface BookingRequest {
  eventId: number;
  customerId: number;
  quantity: number;
}

export interface BookingResponse {
  id: number;
  eventId: number;
  eventTitle: string;
  customerId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  createdAt: string;
}
