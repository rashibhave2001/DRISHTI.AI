// User related types
import { Location } from './location';

export interface BaseUser {
  id: string;
  email: string;
  phone: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Citizen extends BaseUser {
  type: 'citizen';
  verificationStatus: 'pending' | 'verified';
  reportCount: number;
  reputation: number;
}

export interface Officer extends BaseUser {
  type: 'officer';
  badgeNumber: string;
  department: string;
  currentLocation?: Location;
  onDutyStatus: boolean;
  assignedCases: string[];
  mcpChannelId?: string;
}

export type User = Citizen | Officer;
