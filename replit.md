# Overview

GroupSync is a social matching application that connects groups of people with similar interests and vibes. The platform enables groups to discover each other, match based on compatibility algorithms, and communicate through real-time chat features. Built as a full-stack web application, it provides a modern social networking experience focused on group-to-group connections rather than individual matching.

## Recent Changes (August 7, 2025)
- Fixed group creation form data validation - ensured interests and lookingFor are sent as arrays
- Implemented complete dual confirmation workflow for matches
- Added automatic venue suggestions when both groups confirm matches
- Enhanced UI with match statistics and confirmation progress indicators
- Integrated real-time chat with venue suggestion cards
- Added photo upload feature to group creation with drag-and-drop support, image validation, and preview functionality

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Framework**: shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: WebSocket integration for live chat functionality
- **Component Structure**: Single-page application with view-based navigation (Discover, Matches, Chats, Profile)

## Backend Architecture
- **Runtime**: Node.js with Express.js server framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful endpoints with WebSocket support for real-time features
- **Request Handling**: Express middleware for JSON parsing, CORS, and request logging
- **Error Handling**: Centralized error middleware with structured error responses

## Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Database Provider**: Neon Database (@neondatabase/serverless) for serverless PostgreSQL
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Development Storage**: In-memory storage implementation for development/testing
- **Session Management**: PostgreSQL-backed sessions using connect-pg-simple

## Database Schema Design
- **Groups**: Core entity storing group information, interests, vibes, and member details
- **Matches**: Junction table managing group-to-group connections with compatibility scores
- **Chat Rooms**: Real-time communication channels linked to confirmed matches
- **Messages**: Chat message storage with group association and metadata
- **Venues**: Location/venue information for activity suggestions

## Real-time Features
- **WebSocket Server**: Integrated WebSocket support for live chat functionality
- **Message Broadcasting**: Real-time message delivery between matched groups
- **Connection Status**: Live online/offline status tracking
- **Event Handling**: Structured WebSocket message types for different real-time events

## Authentication & User Management
- **Session-based Authentication**: PostgreSQL-backed session storage
- **Group Context**: User authentication tied to group membership and roles
- **Permission System**: Role-based access within groups (Admin, Member)

## Matching Algorithm
- **Compatibility Scoring**: Multi-factor algorithm considering interests, vibes, and preferences
- **Interest Overlap**: Weighted scoring based on shared interests between groups
- **Vibe Compatibility**: Matrix-based compatibility scoring for group personalities
- **Size Compatibility**: Group size preference matching
- **Location Awareness**: Distance-based filtering and matching

## Development Architecture
- **Monorepo Structure**: Shared types and schemas between client and server
- **Hot Reloading**: Vite development server with HMR for rapid development
- **Type Safety**: End-to-end TypeScript with shared schema validation
- **Code Organization**: Clear separation between client, server, and shared code

# External Dependencies

## Database & Storage
- **Neon Database**: Serverless PostgreSQL database hosting
- **Drizzle ORM**: Type-safe database operations and migrations
- **connect-pg-simple**: PostgreSQL session store for Express sessions

## UI & Design System
- **Radix UI**: Headless, accessible component primitives
- **Tailwind CSS**: Utility-first CSS framework for styling
- **shadcn/ui**: Pre-built component library with consistent design tokens
- **Lucide React**: Icon library for consistent iconography

## State Management & API
- **TanStack Query**: Server state management, caching, and synchronization
- **React Hook Form**: Form state management with validation
- **Zod**: Runtime type validation and schema parsing

## Real-time Communication
- **WebSocket (ws)**: Native WebSocket implementation for real-time features
- **Custom WebSocket Hooks**: React hooks for WebSocket connection management

## Development Tools
- **Vite**: Fast build tool and development server
- **TypeScript**: Static type checking and enhanced developer experience
- **ESBuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing with Tailwind CSS integration

## Utility Libraries
- **date-fns**: Date manipulation and formatting utilities
- **clsx**: Conditional CSS class composition
- **class-variance-authority**: Type-safe component variant management
- **nanoid**: URL-safe unique ID generation