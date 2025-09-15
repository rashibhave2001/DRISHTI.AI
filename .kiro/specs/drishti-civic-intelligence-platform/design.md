# DRISHTI Design Document

## Overview

DRISHTI is architected as a comprehensive civic intelligence platform with a React Native frontend and a sophisticated backend powered by three autonomous AI agents. The system integrates Google Maps Platform services, MCP (Mission Critical Push-to-Talk) communication, and real-time data processing to create a seamless two-sided platform for citizens and authorities.

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph "Mobile Applications (React Native)"
        CA[Citizen App]
        AP[Authority Portal]
    end
    
    subgraph "API Gateway & Load Balancer"
        ALB[Application Load Balancer]
        AG[API Gateway]
    end
    
    subgraph "Backend Services"
        AS[Authentication Service]
        RS[Report Service]
        NS[Notification Service]
        MS[Media Service]
        GS[Geospatial Service]
    end
    
    subgraph "Agentic AI Framework"
        TAA[Triage & Analysis Agent]
        CIA[City Intelligence Agent]
        DA[Dispatch Agent]
    end
    
    subgraph "External Services"
        GM[Google Maps Platform]
        MCP[MCP Server]
        WS[Weather Service]
        ES[Event Service]
    end
    
    subgraph "Data Layer"
        PG[(PostgreSQL + PostGIS)]
        MG[(MongoDB)]
        RD[(Redis Cache)]
        S3[(Media Storage)]
    end
    
    CA --> ALB
    AP --> ALB
    ALB --> AG
    AG --> AS
    AG --> RS
    AG --> NS
    AG --> MS
    AG --> GS
    
    RS --> TAA
    GS --> CIA
    NS --> DA
    
    TAA --> PG
    TAA --> MG
    CIA --> PG
    CIA --> GM
    DA --> MCP
    
    MS --> S3
    GS --> GM
```

### Technology Stack

**Frontend:**
- React Native 0.72+
- TypeScript for type safety
- React Navigation 6 for navigation
- React Native Maps (Google Maps)
- React Native Vector Icons
- React Native Reanimated 3 for animations
- Zustand for state management
- React Query for server state management

**Backend:**
- Node.js with Express.js
- TypeScript
- Socket.io for real-time communication
- Bull Queue for job processing
- JWT for authentication
- Multer for file uploads

**AI/ML Stack:**
- Python microservices for AI agents
- TensorFlow/PyTorch for computer vision
- OpenAI Whisper for speech-to-text
- Transformers library for NLP
- OpenCV for image processing

**Databases:**
- PostgreSQL 15+ with PostGIS extension
- MongoDB for flexible document storage
- Redis for caching and session management

**External Integrations:**
- Google Maps Platform (Maps SDK, Places API, Routes API, Geocoding API)
- MCP Server for mission-critical communication
- AWS S3 for media storage
- Weather API integration
- Public event calendar APIs

## Components and Interfaces

### React Native Application Structure

```
src/
├── components/           # Reusable UI components
│   ├── common/          # Generic components
│   ├── maps/            # Map-related components
│   ├── forms/           # Form components
│   └── media/           # Media handling components
├── screens/             # Screen components
│   ├── citizen/         # Citizen app screens
│   ├── authority/       # Authority portal screens
│   └── shared/          # Shared screens
├── navigation/          # Navigation configuration
├── services/            # API and external service integrations
├── stores/              # State management
├── utils/               # Utility functions
├── types/               # TypeScript type definitions
└── assets/              # Static assets
```

### Core Components

#### 1. Map Component (`MapView`)
```typescript
interface MapViewProps {
  reports: Report[];
  userLocation: Location;
  onRegionChange: (region: Region) => void;
  onMarkerPress: (report: Report) => void;
  theme: 'light' | 'dark';
}
```

#### 2. Report Form Component (`ReportForm`)
```typescript
interface ReportFormProps {
  onSubmit: (report: ReportData) => void;
  location: Location;
  mediaCapture: MediaCaptureService;
}
```

#### 3. AI Analysis Display (`AnalysisResults`)
```typescript
interface AnalysisResultsProps {
  analysis: AIAnalysis;
  confidence: number;
  recommendations: string[];
}
```

### Backend Service Interfaces

#### 1. Report Service API
```typescript
interface ReportService {
  createReport(data: CreateReportRequest): Promise<Report>;
  getReports(filters: ReportFilters): Promise<Report[]>;
  updateReportStatus(id: string, status: ReportStatus): Promise<Report>;
  getReportAnalysis(id: string): Promise<AIAnalysis>;
}
```

#### 2. Geospatial Service API
```typescript
interface GeospatialService {
  getAreaAnalysis(bounds: GeoBounds): Promise<AreaAnalysis>;
  getPredictiveInsights(location: Location, time: Date): Promise<PredictiveData>;
  getRouteWithIssues(origin: Location, destination: Location): Promise<RouteWithIssues>;
}
```

#### 3. MCP Integration Service
```typescript
interface MCPService {
  createSecureChannel(participants: string[]): Promise<ChannelInfo>;
  sendAlert(officerId: string, alert: Alert): Promise<void>;
  getOnDutyOfficers(location: Location): Promise<Officer[]>;
}
```

## Data Models

### Core Data Models

#### Report Model
```typescript
interface Report {
  id: string;
  citizenId: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  media: MediaFile[];
  description: string;
  category: ReportCategory;
  status: ReportStatus;
  aiAnalysis: AIAnalysis;
  createdAt: Date;
  updatedAt: Date;
}

interface AIAnalysis {
  severity: 'Low' | 'Medium' | 'High';
  priority: number; // 1-10
  tags: string[];
  summary: string;
  recommendedResponseTime: string;
  confidence: number;
  detectedObjects: string[];
  sentiment: number; // -1 to 1
}
```

#### User Models
```typescript
interface Citizen {
  id: string;
  email: string;
  phone: string;
  verificationStatus: 'pending' | 'verified';
  reportCount: number;
  reputation: number;
}

interface Officer {
  id: string;
  badgeNumber: string;
  department: string;
  currentLocation?: Location;
  onDutyStatus: boolean;
  assignedCases: string[];
  mcpChannelId?: string;
}
```

#### Geospatial Models
```typescript
interface AreaAnalysis {
  bounds: GeoBounds;
  moodScore: number; // -1 to 1
  issueCount: number;
  severityDistribution: {
    low: number;
    medium: number;
    high: number;
  };
  trendingIssues: string[];
  lastUpdated: Date;
}

interface PredictiveData {
  location: Location;
  predictedTime: Date;
  trafficLevel: 'Low' | 'Medium' | 'High';
  expectedIssues: PredictedIssue[];
  weatherImpact: WeatherImpact;
  eventImpact: EventImpact[];
}
```

## Error Handling

### Frontend Error Handling Strategy

1. **Network Errors**: Implement retry logic with exponential backoff
2. **Location Errors**: Graceful fallback to manual location entry
3. **Media Capture Errors**: Alternative capture methods and user guidance
4. **AI Analysis Failures**: Display partial results with confidence indicators

```typescript
class ErrorHandler {
  static handleNetworkError(error: NetworkError): void {
    // Implement retry logic and user notification
  }
  
  static handleLocationError(error: LocationError): void {
    // Fallback to manual location entry
  }
  
  static handleMediaError(error: MediaError): void {
    // Provide alternative capture options
  }
}
```

### Backend Error Handling

1. **AI Agent Failures**: Circuit breaker pattern with fallback to manual processing
2. **Database Errors**: Connection pooling and automatic failover
3. **External API Failures**: Graceful degradation and caching strategies
4. **MCP Communication Errors**: Alternative notification channels

```typescript
class AIAgentCircuitBreaker {
  private failureCount = 0;
  private lastFailureTime?: Date;
  
  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.isOpen()) {
      throw new Error('Circuit breaker is open');
    }
    
    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
}
```

## Testing Strategy

### Frontend Testing

1. **Unit Tests**: Jest and React Native Testing Library
   - Component rendering and behavior
   - Utility function testing
   - State management testing

2. **Integration Tests**: Detox for E2E testing
   - User flow testing
   - Navigation testing
   - API integration testing

3. **Performance Tests**: Flipper and React Native Performance
   - Memory usage monitoring
   - Render performance testing
   - Network request optimization

### Backend Testing

1. **Unit Tests**: Jest with TypeScript
   - Service layer testing
   - Database query testing
   - AI agent logic testing

2. **Integration Tests**: Supertest for API testing
   - Endpoint testing
   - Database integration testing
   - External service mocking

3. **Load Tests**: Artillery.js
   - Concurrent user simulation
   - Database performance under load
   - AI processing capacity testing

### AI Agent Testing

1. **Model Accuracy Tests**: Custom test suites
   - Computer vision accuracy benchmarks
   - NLP sentiment analysis validation
   - Speech-to-text accuracy testing

2. **Performance Tests**: 
   - Processing time benchmarks
   - Memory usage monitoring
   - Concurrent processing capacity

### Security Testing

1. **Authentication Testing**: JWT validation and session management
2. **Authorization Testing**: Role-based access control validation
3. **Data Encryption**: End-to-end encryption validation
4. **MCP Security**: Secure communication channel testing

### Test Data Management

```typescript
interface TestDataFactory {
  createMockReport(overrides?: Partial<Report>): Report;
  createMockCitizen(overrides?: Partial<Citizen>): Citizen;
  createMockOfficer(overrides?: Partial<Officer>): Officer;
  createMockAIAnalysis(overrides?: Partial<AIAnalysis>): AIAnalysis;
}
```

### Continuous Integration Pipeline

1. **Code Quality**: ESLint, Prettier, TypeScript compilation
2. **Testing**: Automated test execution on all PRs
3. **Security Scanning**: Dependency vulnerability scanning
4. **Performance Monitoring**: Bundle size analysis and performance regression detection
5. **Deployment**: Automated deployment to staging and production environments