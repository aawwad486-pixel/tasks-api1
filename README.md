# Tasks API

A small REST API for tasks (create, list, read, update, delete), built with Node.js, Express and TypeScript, and packaged with Docker and Docker Compose.

- Multi-stage `Dockerfile` with a pinned base image (`node:24.22.2-alpine3.24` + digest, never `latest`).
- The app runs as a non-root user (`node`, uid 1000) on a read-only filesystem.
- `.dockerignore` keeps `.env`, `node_modules` and `.git` out of the build context and the image.
- `docker-compose.yml` with a healthcheck on `GET /health`.
- Input validation with zod, one JSON response format, error messages in English and Arabic.
- 58 automated tests (Vitest + supertest) with a 95% line coverage gate.

The data is kept in memory to keep the API light. It resets when the container restarts.

## Deploy on a VPS

- **Server OS:** Ubuntu 24.04.5 LTS
- **Production URL:** `http://159.69.64.171:3000`
- **Health Check Endpoint:** `http://159.69.64.171:3000/health`
- **Deployment Notes & Screenshots:** See `docs/notes.md` and `docs/screenshots/`
