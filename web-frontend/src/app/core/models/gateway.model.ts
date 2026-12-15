export interface ActuatorHealthResponse {
  status: 'UP' | 'DOWN' | 'OUT_OF_SERVICE' | 'UNKNOWN';
  groups?: string[];
  components?: Record<string, { status: string; details?: Record<string, unknown> }>;
}

export interface GatewayRouteDefinition {
  route_id: string;
  uri: string;
  order: number;
  predicate?: string;
  filters?: string[];
}

export interface ProblemDetailError {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  error?: string;
  path?: string;
  requestId?: string;
  timestamp?: string;
}

export interface ApiTraceEntry {
  id: string;
  method: string;
  url: string;
  correlationId: string;
  status: number;
  durationMs: number;
  servedBy: string | null;
  timestamp: string;
}
