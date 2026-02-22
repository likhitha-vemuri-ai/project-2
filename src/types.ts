export type UserRole = 'citizen' | 'asha' | 'government';

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  district?: string;
  village?: string;
}

export interface HealthRecord {
  id: number;
  user_id: number;
  name: string;
  age: number;
  gender: string;
  house_no: string;
  street: string;
  ward_no: string;
  village: string;
  district: string;
  state: string;
  problem: string;
  facilities_needed: string;
  symptoms: string;
  latitude: number;
  longitude: number;
  status: 'Normal' | 'Emergency';
  process_status: 'Pending' | 'In Progress' | 'Resolved';
  created_at: string;
}
