# EtixLink - Recruitment Management Platform

## Overview

EtixLink is a comprehensive recruitment management system built with React and Express.js. The application provides tools for managing candidate databases, performing advanced searches, tracking recruitment metrics, and handling CV uploads with file storage capabilities. It features a modern, professional interface designed for HR professionals and recruiters to streamline their hiring processes.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern component patterns
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management and caching
- **UI Components**: Radix UI primitives with shadcn/ui design system for consistent, accessible components
- **Styling**: Tailwind CSS with CSS variables for theming and responsive design
- **Forms**: React Hook Form with Zod validation for type-safe form handling
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules for modern JavaScript features
- **Data Layer**: In-memory storage implementation with interface-based design for easy database migration
- **File Uploads**: Uppy integration for user-friendly file upload experience
- **API Design**: RESTful endpoints with consistent error handling and request logging

### Database Design
- **Schema**: Drizzle ORM with PostgreSQL dialect for type-safe database operations
- **Tables**: 
  - `candidates`: Core candidate information with technologies stored as JSONB
  - `search_criteria`: Saved search configurations for repeated use
  - `candidate_actions`: Action tracking (proposed, downloaded, retained, validated)
  - `metrics`: Dashboard analytics and reporting data
- **Relationships**: Foreign key constraints ensure data integrity between candidates and actions

### Authentication & Authorization
- **Object ACL**: Implements access control lists for file storage with group-based permissions
- **File Security**: Custom metadata system for controlling object access based on user groups
- **Session Management**: Cookie-based authentication with secure defaults

### File Storage & Management
- **Storage Backend**: Google Cloud Storage integration via Replit's sidecar service
- **Upload Strategy**: Direct-to-cloud uploads using presigned URLs for scalability
- **Access Control**: Custom ACL system with permission-based file access
- **File Organization**: Structured object paths with public/private access patterns

### Automatic CV Import & Parsing
- **Intelligent Extraction**: Automatic parsing of PDF and DOCX files to extract candidate information
- **Field Detection**: Smart recognition of name, email, position, experience, location, and technologies
- **Technology Recognition**: French-oriented keyword dictionary for technical skills detection
- **Confidence Scoring**: AI-powered scoring system to determine extraction reliability
- **Graceful Fallback**: Manual form completion when automatic parsing has low confidence
- **Batch Upload Capability**: Multi-file selection from folders supporting up to 20 simultaneous CV uploads
- **Sequential Processing**: Files processed one by one to prevent server overload with real-time status tracking
- **Duplicate Prevention**: Filename-based deduplication prevents duplicate uploads within sessions
- **File Processing**: 
  - PDF parsing via pdf-parse library with dynamic imports
  - DOCX processing through mammoth for text extraction
  - Server-side processing with ObjectStorageService integration
- **User Experience**: Real-time parsing indicators, per-file status tracking, automatic form pre-filling, and comprehensive batch creation feedback

## External Dependencies

### Cloud Services
- **Google Cloud Storage**: Primary file storage for CV documents and attachments
- **Neon Database**: PostgreSQL hosting service for production database
- **Replit Infrastructure**: Development and deployment platform with sidecar services

### UI & Design System
- **Radix UI**: Headless component primitives for accessibility and customization
- **shadcn/ui**: Pre-built component library with consistent design patterns
- **Tailwind CSS**: Utility-first CSS framework for rapid UI development
- **Lucide React**: Consistent icon library for professional interface design

### Form & Data Handling
- **React Hook Form**: Performant form library with minimal re-renders
- **Zod**: Runtime type validation for form inputs and API responses
- **TanStack Query**: Server state management with caching and background updates

### File Upload & Processing
- **Uppy**: Modular file upload library with dashboard interface
- **AWS S3 Plugin**: Direct cloud storage uploads with progress tracking

### Development Tools
- **TypeScript**: Static type checking for improved code quality
- **Vite**: Fast build tool with hot module replacement
- **ESBuild**: Fast JavaScript bundler for server-side code
- **Drizzle Kit**: Database migration and schema management tools