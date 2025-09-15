// Report related types
import { Location } from './location';

export interface MediaFile {
  id: string;
  type: 'image' | 'video' | 'audio';
  uri: string;
  size: number;
  mimeType: string;
}

export interface AIAnalysis {
  severity: 'Low' | 'Medium' | 'High';
  priority: number; // 1-10
  tags: string[];
  summary: string;
  recommendedResponseTime: string;
  confidence: number;
  detectedObjects: string[];
  sentiment: number; // -1 to 1
}

export interface Report {
  id: string;
  citizenId: string;
  location: Location;
  media: MediaFile[];
  description: string;
  category: string;
  status: 'pending' | 'processing' | 'assigned' | 'resolved';
  aiAnalysis?: AIAnalysis;
  createdAt: Date;
  updatedAt: Date;
}
