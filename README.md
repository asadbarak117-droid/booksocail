# BOOKSCIAL — A Social Digital Library

Read. Share. Discuss. Connect.

BOOKSCIAL is a TypeScript monorepo foundation for a social digital library. The frontend is a React PWA foundation; the backend is an Express REST API with a Prisma client configured for MySQL.

## Requirements

- Node.js 20.19+ or 22.12+ (Node 24 is supported)
- npm 10+
- MySQL for database-backed features

## Setup

1. Install dependencies from the repository root with `npm install`.
2. Copy `backend/.env.example` to `backend/.env` and fill in local values. Set a strong random `JWT_SECRET`; never commit `.env` files.
3. Copy `frontend/.env.example` to `frontend/.env` if the API URL differs from its local default.
4. Generate Prisma Client with `npm run prisma:generate --workspace backend`.
5. Start the API using `npm run dev:backend` and the frontend using `npm run dev:frontend` in separate terminals.

The API health check is available at `http://localhost:5000/api/health`. The Prisma client is initialized in the API code, but no database connection or migration is performed during setup. Configure MySQL and explicitly run migrations when ready.

## PWA scope

The frontend includes a web manifest, generated service worker configuration, precaching for build assets, an offline navigation fallback, and an IndexedDB database foundation. Private API responses are not cached. IndexedDB persistence and background synchronization of real user data require product-specific data models and API conflict rules before implementation.

Push notifications require a notification service, subscription endpoints, VAPID credentials, and user consent. They are not enabled in this foundation.

## Content rights

Book upload and reading features must track authorization and licensing. Only content BOOKSCIAL is permitted to distribute should be stored or served by the platform.
