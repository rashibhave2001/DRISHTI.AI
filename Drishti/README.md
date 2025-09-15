# DRISHTI - Civic Intelligence Platform

A state-of-the-art, cross-platform mobile application built using React Native that functions as a two-sided civic intelligence platform.

## Project Structure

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

## Technology Stack

- **React Native 0.81.1** with TypeScript
- **React Navigation 6** for navigation
- **React Native Maps** for Google Maps integration
- **Zustand** for state management
- **React Query** for server state management
- **React Native Reanimated 3** for animations

## Development Setup

### Prerequisites

- Node.js >= 20
- React Native CLI
- iOS: Xcode and CocoaPods
- Android: Android Studio and SDK

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. For iOS, install CocoaPods dependencies:
   ```bash
   cd ios && pod install
   ```

### Available Scripts

- `npm start` - Start Metro bundler
- `npm run ios` - Run on iOS simulator
- `npm run android` - Run on Android emulator
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check code formatting
- `npm run type-check` - Run TypeScript type checking
- `npm test` - Run tests

### Development Guidelines

- Use TypeScript strict mode
- Follow ESLint and Prettier configurations
- Use path aliases for imports (e.g., `@/components`, `@/utils`)
- Write tests for all components and utilities
- Follow the established folder structure

## Features

### Citizen App
- Issue reporting with multimedia evidence
- Google Maps integration with real-time civic intelligence
- Civic services discovery
- Predictive insights for navigation

### Authority Portal
- AI-driven case management dashboard
- Real-time report processing and analysis
- MCP (Mission Critical Push-to-Talk) integration
- Automated dispatch and officer coordination

### AI Agents
- **Triage & Analysis Agent**: Automated report analysis using computer vision and NLP
- **City Intelligence Agent**: Real-time area analysis and predictive insights
- **Dispatch Agent**: Automated officer assignment and communication coordination

## Configuration

The project uses several configuration files:

- `tsconfig.json` - TypeScript configuration with strict mode
- `.eslintrc.js` - ESLint rules and settings
- `.prettierrc.js` - Code formatting rules
- `metro.config.js` - Metro bundler configuration with path aliases
- `babel.config.js` - Babel transformation settings

## Path Aliases

The project supports path aliases for cleaner imports:

- `@/` - src directory
- `@/components` - components directory
- `@/screens` - screens directory
- `@/services` - services directory
- `@/utils` - utils directory
- `@/types` - types directory
- `@/stores` - stores directory
- `@/navigation` - navigation directory
- `@/assets` - assets directory

## Next Steps

This completes the project setup and core infrastructure. The next tasks will involve:

1. Backend foundation and database setup
2. Authentication and user management
3. Core data models implementation
4. Google Maps integration
5. Media capture and upload system

## License

Private - DRISHTI Civic Intelligence Platform