# DRISHTI Backend

DRISHTI Civic Intelligence Platform Backend - A comprehensive Node.js/Express server with TypeScript, PostgreSQL with PostGIS, MongoDB, and Redis integration.

## Features

- **Express.js** with TypeScript for robust API development
- **PostgreSQL with PostGIS** for geospatial data and relational storage
- **MongoDB** for flexible document storage (AI analysis, media metadata)
- **Redis** for caching and session management
- **Socket.io** for real-time communication
- **JWT Authentication** with role-based access control
- **Comprehensive logging** with Winston
- **Database migrations** and seeding
- **Error handling** with custom error classes
- **Environment configuration** with validation

## Prerequisites

- Node.js 18.0.0 or higher
- PostgreSQL 13+ with PostGIS extension
- MongoDB 5.0+
- Redis 6.0+

## Installation

1. Clone the repository and navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Copy environment configuration:
```bash
cp .env.example .env
```

4. Update the `.env` file with your database credentials and API keys.

## Database Setup

### PostgreSQL with PostGIS

1. Create a PostgreSQL database:
```sql
CREATE DATABASE drishti_db;
CREATE USER drishti_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE drishti_db TO drishti_user;
```

2. Enable PostGIS extension:
```sql
\c drishti_db
CREATE EXTENSION postgis;
```

### MongoDB

Ensure MongoDB is running and accessible at the URI specified in your `.env` file.

### Redis

Ensure Redis is running and accessible at the configuration specified in your `.env` file.

## Running the Application

### Development Mode

```bash
npm run dev
```

This starts the server with hot-reload using ts-node-dev.

### Production Mode

```bash
npm run build
npm start
```

## Database Operations

### Run Migrations

```bash
npm run migrate
```

### Seed Database

```bash
npm run seed
```

### Clear Database (Development Only)

```bash
npm run seed clear
```

## API Endpoints

### Health Check

```
GET /health
```

Returns server health status and database connectivity information.

### API Base

```
GET /api/v1
```

Base API endpoint (currently returns a ready message).

## Project Structure

```
src/
├── config/           # Database and environment configuration
│   ├── environment.ts
│   ├── postgresql.ts
│   ├── mongodb.ts
│   └── redis.ts
├── database/         # Database migrations and seeds
│   ├── migrations/
│   └── seeds/
├── middleware/       # Express middleware
│   ├── errorHandler.ts
│   └── notFoundHandler.ts
├── utils/           # Utility functions
│   └── logger.ts
└── server.ts        # Main server file
```

## Environment Variables

Key environment variables (see `.env.example` for complete list):

- `NODE_ENV`: Environment (development/production/test)
- `PORT`: Server port (default: 5000)
- `DATABASE_URL`: PostgreSQL connection string
- `MONGODB_URI`: MongoDB connection string
- `REDIS_URL`: Redis connection string
- `JWT_SECRET`: JWT signing secret
- `GOOGLE_MAPS_API_KEY`: Google Maps API key

## Database Schema

The application uses a comprehensive schema with the following main entities:

- **Users**: Base user table for both citizens and officers
- **Citizens**: Citizen-specific information
- **Officers**: Officer-specific information with geospatial tracking
- **Reports**: Civic issue reports with geospatial data
- **Media Files**: Associated media files for reports
- **Notifications**: System notifications
- **Area Analysis Cache**: Cached geospatial analysis data

## Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm test -- --coverage
```

## Logging

The application uses Winston for comprehensive logging:

- **Console**: Development environment with colorized output
- **File**: All logs saved to `logs/drishti.log`
- **Error File**: Errors saved to `logs/error.log`
- **Exception/Rejection Handling**: Automatic logging of uncaught exceptions

## Error Handling

Comprehensive error handling with:

- Custom error classes for different scenarios
- Async error wrapper for route handlers
- Global error handler middleware
- Structured error responses
- Security event logging

## Performance Features

- Connection pooling for PostgreSQL
- Redis caching layer
- Geospatial indexing for location-based queries
- Optimized database queries with proper indexing
- Request/response logging for monitoring

## Security Features

- JWT-based authentication
- Role-based access control
- Input validation with Joi
- Security headers with Helmet
- Rate limiting configuration
- Secure password hashing with bcrypt

## Development

### Code Quality

- ESLint for code linting
- Prettier for code formatting
- TypeScript for type safety
- Comprehensive error handling

### Database Development

- Migration system for schema changes
- Seeding system for test data
- Database connection health checks
- Transaction support

## Production Deployment

1. Set `NODE_ENV=production`
2. Configure production database connections
3. Set secure JWT secrets
4. Configure external API keys
5. Set up proper logging and monitoring
6. Configure reverse proxy (nginx/Apache)
7. Set up SSL certificates

## Contributing

1. Follow TypeScript and ESLint configurations
2. Write tests for new features
3. Update documentation
4. Follow conventional commit messages
5. Ensure all tests pass before submitting PRs

## License

This project is part of the DRISHTI Civic Intelligence Platform.