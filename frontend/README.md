# SwipeBite Frontend

Modern, responsive React + TypeScript + Vite frontend for the **SwipeBite** Spring Boot Microservices food discovery and ordering platform.

## Tech Stack

- **React 19** & **TypeScript** (strict mode)
- **Vite** + **Tailwind CSS**
- **React Router DOM** (role-guarded & lazy-loaded routes)
- **Axios** (centralized API Gateway client)
- **Framer Motion** (touch & mouse swipe gestures)
- **React Hook Form** + **Zod** (schema-driven validation)
- **Lucide React** (icons)

## Prerequisites & Setup

1. Ensure the SwipeBite backend microservices and API Gateway (`http://localhost:8080`) are running.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables:
   - Copy `.env.example` to `.env`:
     ```env
     VITE_API_BASE_URL=http://localhost:8080
     ```
   - **Note on local CORS:** Because the backend `api-gateway` does not currently expose CORS headers, `vite.config.ts` includes a `/api` dev proxy targeting `http://localhost:8080`. If you encounter CORS errors when calling `http://localhost:8080` directly from `http://localhost:5173`, set `VITE_API_BASE_URL=` (empty) in `.env.local` so requests route through Vite's proxy.
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   ```

## Backend Documentation

- [docs/BACKEND_API_REFERENCE.md](./docs/BACKEND_API_REFERENCE.md) — Verified endpoints, DTOs, headers, and role permissions.
- [docs/BACKEND_INTEGRATION_NOTES.md](./docs/BACKEND_INTEGRATION_NOTES.md) — Discovered constraints and integration notes.
