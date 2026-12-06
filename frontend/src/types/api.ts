// Hand-written mirrors of the Express API responses. Keep in sync with
// backend/src/models/* and backend/src/controllers/*.

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export type ServiceColor = "blue" | "purple" | "sky" | "amber" | "orange" | "indigo" | "green";

// backend/src/models/ServiceCategory.js
export interface ServiceCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  color: ServiceColor;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// backend/src/controllers/health.controller.js
export interface HealthStatus {
  status: "ok" | "degraded";
  service: string;
  version: string;
  database: {
    state: "disconnected" | "connected" | "connecting" | "disconnecting" | "unknown";
    name: string | null;
    configured: boolean;
  };
  timestamp: string;
}
