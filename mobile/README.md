# FuelFriend Mobile Agent App

A React Native mobile application for FuelFriend fuel delivery agents, built with Expo for cross-platform compatibility.

## Features

### Core Functionality
- **Real-time Order Management**: Receive, accept, and track fuel delivery orders
- **10-Step Face Verification**: Secure biometric authentication for agent safety
- **Live Customer Tracking**: Real-time GPS tracking with interactive maps
- **Multi-currency Support**: Global operations with USD, EUR, GBP, JPY, IDR, AED
- **Native Push Notifications**: Instant order alerts and status updates

### User Interface
- **Clean Icon-only Navigation**: Minimalist bottom navigation with 28x28px icons
- **FuelFriend Green Theme**: Professional green color scheme (#22C55E)
- **Dark/Light Mode**: Adaptive theming for different lighting conditions
- **Native Mobile Components**: Platform-specific UI elements for iOS and Android

### Backend Integration
- **Full API Connectivity**: Complete integration with existing Express backend
- **WebSocket Real-time Updates**: Live order broadcasting and status changes
- **Worldwide Order System**: Global fuel delivery operations support
- **Professional Logging**: Comprehensive request/response tracking

## Technology Stack

### Frontend
- **React Native 0.74.2** with TypeScript
- **Expo SDK 51** for cross-platform development
- **React Navigation 6** for native navigation
- **React Query** for server state management
- **React Native Maps** with Mapbox integration
- **React Native Paper** for Material Design components

### Backend (Shared with Web App)
- **Express.js** with TypeScript
- **PostgreSQL** database with Drizzle ORM
- **WebSocket** real-time communication
- **20+ API endpoints** for comprehensive functionality
- **Multi-currency pricing** and payment processing

### Mobile-Specific Features
- **Expo Camera** for face verification
- **Expo Location** for GPS tracking
- **Expo Face Detector** for biometric authentication
- **React Native Vector Icons** for consistent iconography
- **React Native Linear Gradient** for visual effects

## Installation & Setup

### Prerequisites
- Node.js 18 or higher
- Expo CLI (`npm install -g @expo/cli`)
- iOS Simulator (for iOS development)
- Android Studio (for Android development)

### Quick Start
```bash
# Navigate to mobile directory
cd mobile

# Install dependencies
npm install

# Start Expo development server
npm start

# Run on specific platform
npm run ios     # iOS Simulator
npm run android # Android Emulator
```

### Backend Setup
The mobile app connects to the same backend as the web application:
```bash
# In root directory
npm run dev  # Starts backend on http://localhost:3000
```

## Project Structure

```
mobile/
├── src/
│   ├── components/
│   │   ├── BottomNavigation.tsx    # Icon-only tab navigation
│   │   └── OrderNotification.tsx   # Real-time order alerts
│   ├── contexts/
│   │   └── ThemeContext.tsx        # Dark/light mode management
│   ├── screens/
│   │   ├── SplashScreen.tsx        # App launch screen
│   │   ├── FaceVerificationScreen.tsx # 10-step biometric auth
│   │   ├── AgentHomeScreen.tsx     # Main dashboard
│   │   ├── AllOrdersScreen.tsx     # Order management tabs
│   │   ├── TrackCustomerScreen.tsx # GPS tracking interface
│   │   └── SettingsScreen.tsx      # App preferences
│   └── utils/
│       └── currency.ts             # Multi-currency formatting
├── App.tsx                         # Root navigation setup
├── app.json                        # Expo configuration
└── package.json                    # Dependencies and scripts
```

## Key Features Detail

### Face Verification System
- **10-step biometric authentication** process
- **Real-time camera preview** with face detection overlay
- **Progressive verification steps** with visual feedback
- **Security-first design** for agent protection

### Order Management
- **Real-time notifications** via WebSocket
- **Accept/decline orders** with 30-second timer
- **Multi-tab interface**: New, Active, History
- **Rich order details** with customer information

### Customer Tracking
- **Interactive map interface** with multiple markers
- **Real-time location updates** every 5 seconds
- **Route visualization** with polyline rendering
- **Quick communication** (call, message, navigate)

### Global Operations
- **Multi-currency support**: Automatic formatting for 6 currencies
- **Worldwide customer data**: Real customer names from multiple countries
- **Time zone handling**: Proper scheduling across regions
- **Localized pricing**: Region-appropriate currency formatting

## Backend API Integration

The mobile app connects to 20+ API endpoints:

### Core APIs
- `GET /api/agent/driver-stats/:id` - Agent statistics
- `GET /api/agent/pending-orders` - New order requests
- `GET /api/agent/active-orders` - Current deliveries
- `POST /api/agent/orders/:id/accept` - Accept order
- `POST /api/agent/orders/:id/decline` - Decline order

### Real-time Features
- `WebSocket /ws` - Live order broadcasting
- Agent registration and status updates
- Order status changes and notifications
- Global order distribution system

## Development Guidelines

### Code Standards
- **TypeScript strict mode** for type safety
- **ESLint configuration** for code quality
- **Consistent naming** following React Native conventions
- **Component-based architecture** for reusability

### Performance Optimization
- **React Query caching** for efficient data fetching
- **Optimized re-renders** with proper dependency management
- **Image optimization** for faster loading
- **Background task management** for battery efficiency

### Testing Strategy
- **Component testing** with React Native Testing Library
- **API integration testing** with mock backends
- **End-to-end testing** with Detox framework
- **Performance monitoring** with Flipper integration

## Deployment

### Android Build
```bash
# Build APK for testing
eas build --platform android --profile preview

# Build AAB for Play Store
eas build --platform android --profile production
```

### iOS Build
```bash
# Build for iOS Simulator
eas build --platform ios --profile preview

# Build for App Store
eas build --platform ios --profile production
```

### Environment Configuration
Set up environment variables in `app.json`:
- `EXPO_PUBLIC_API_URL`: Backend API endpoint
- `EXPO_PUBLIC_WS_URL`: WebSocket connection URL
- `EXPO_PUBLIC_MAPBOX_TOKEN`: Mapbox access token

## Architecture Integration

The mobile app seamlessly integrates with the existing fullstack architecture:

### Shared Backend
- **Same PostgreSQL database** as web application
- **Identical API endpoints** for consistency
- **Shared WebSocket server** for real-time updates
- **Common authentication system** for security

### Data Synchronization
- **Real-time order updates** across all platforms
- **Consistent agent status** between web and mobile
- **Synchronized customer data** and delivery tracking
- **Unified analytics and reporting**

This React Native mobile app provides agents with a professional, feature-rich platform for managing fuel deliveries while maintaining full compatibility with the existing web infrastructure.