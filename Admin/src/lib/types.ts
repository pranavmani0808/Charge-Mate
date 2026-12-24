export type AvailabilityStatus = 'available' | 'occupied' | 'offline' | 'unknown';

export interface StationStatus {
  station_id: string;
  status: AvailabilityStatus;
  updated_at: string; // ISO timestamp
}
