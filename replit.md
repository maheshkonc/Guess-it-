# Fan Quiz Platform

## Overview

A gamified web application where fans test their knowledge of anime, movies, and TV series through progressive difficulty quizzes. Users advance through 10 star levels per show, answer boss questions to level up, earn badges for achievements, and compete on global leaderboards. The platform draws design inspiration from Duolingo, Kahoot, Netflix, and Steam for an energetic, reward-focused experience.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state, local React state for UI
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Animations**: Framer Motion for celebrations and transitions
- **Build Tool**: Vite with custom plugins for Replit integration

The frontend follows a pages-based structure with shared components. Key pages include Landing, Home (show library), Quiz, Leaderboard, Profile, and Mind Reading. Custom components handle quiz questions, star displays, celebration modals, and badge cards.

### Mind Reading Feature
A fun AI-powered guessing game where:
- Users think of a character (anime/movie/TV), animal, or object
- The AI agent asks strategic yes/no questions to narrow down possibilities
- After gathering enough clues, the agent makes a guess
- Page: `/mind-reading` with chat-style interface
- Backend: POST `/api/mind-reading/ask` and `/api/mind-reading/guess` endpoints
- Uses OpenAI GPT-4o for intelligent question generation and guessing

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Pattern**: RESTful JSON API under `/api/*` prefix
- **Authentication**: Replit OpenID Connect (OIDC) with Passport.js
- **Session Management**: express-session with PostgreSQL session store (connect-pg-simple)

Routes are registered in `server/routes.ts` with authentication middleware protecting user-specific endpoints. The storage layer abstracts all database operations through an `IStorage` interface in `server/storage.ts`.

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` (shared between client and server)
- **Migrations**: Drizzle Kit with `drizzle-kit push` for schema sync

Core tables include:
- `users` - User profiles with total stars count and `isAdmin` flag
- `shows` - Anime, movies, TV series catalog
- `questions` - Quiz questions with difficulty levels
- `userProgress` - Per-show star levels for each user
- `badges` and `userBadges` - Achievement system
- `quizSessions` - Quiz attempt tracking
- `sessions` - Authentication sessions

### Admin System
- **Admin Flag**: Users have an `isAdmin` boolean field in the database
- **First User**: The first user to register automatically becomes an admin
- **Admin Routes**: Protected API endpoints under `/api/admin/*` for managing content
- **Admin Page**: `/admin` route with tabbed interface for Shows, Questions, Users, and Badges
- **Admin Middleware**: `isAdmin` middleware in routes.ts checks admin status before granting access

### Authentication Flow
Replit Auth via OpenID Connect handles user authentication. The `setupAuth` function configures Passport with OIDC strategy, and `isAuthenticated` middleware protects API routes. Users are automatically created/updated on login via `upsertUser`.

### Build System
- Development: Vite dev server with HMR proxied through Express
- Production: Vite builds static assets to `dist/public`, esbuild bundles server to `dist/index.cjs`
- Script: `script/build.ts` handles the full production build

## External Dependencies

### Database
- PostgreSQL via `DATABASE_URL` environment variable
- Drizzle ORM for type-safe queries
- connect-pg-simple for session storage

### Authentication
- Replit OpenID Connect provider
- Required environment variables: `REPL_ID`, `ISSUER_URL`, `SESSION_SECRET`

### UI Libraries
- shadcn/ui components (Radix UI primitives)
- Lucide React for icons
- Google Fonts: Inter (body) and Poppins (display)

### Key NPM Packages
- `@tanstack/react-query` - Data fetching and caching
- `framer-motion` - Animations
- `wouter` - Client routing
- `drizzle-orm` / `drizzle-zod` - Database ORM with Zod validation
- `passport` / `openid-client` - Authentication