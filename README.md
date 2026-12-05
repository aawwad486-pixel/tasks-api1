# Tasks API

A small REST API for tasks (create, list, read, update, delete), built with Node.js, Express and TypeScript,
and packaged with Docker and Docker Compose.

- Multi-stage `Dockerfile` with a pinned base image (`node:24.22.2-alpine3.24` + digest, never `latest`).
- The app runs as a non-root user (`node`, uid 1000) on a read-only filesystem.
- `.dockerignore` keeps `.env`, `node_modules` and `.git` out of the build context and the image.
- `docker-compose.yml` with a healthcheck on `GET /health`.
- Input validation with zod, one JSON response format, error messages in English and Arabic.
- 58 automated tests (Vitest + supertest) with a 95% line coverage gate.

The data is kept in memory to keep the API light. It resets when the container restarts.

## Requirements

- Docker Engine 25+ and Docker Compose 2.24+ (`docker version`, `docker compose version`).
  The healthcheck uses `start_interval` (Engine 25+), and the optional `env_file` uses `required: false`
  (Compose 2.24+).
- Only for local development without Docker: Node.js 24 and pnpm (through `corepack`).

## Quick start (Docker Compose)

```bash
# Build the image and start the container in the background.
# --wait returns when the healthcheck reports "healthy".
docker compose up -d --build --wait

# Check the state and the health.
docker compose ps
docker inspect --format '{{.State.Health.Status}}' tasks-api

# Test the API.
curl http://127.0.0.1:3000/health

# Read the logs.
docker compose logs -f api

# Stop the container (keeps it).
docker compose stop

# Start it again.
docker compose start

# Stop and remove the container and its network.
docker compose down
```

The port is published on `127.0.0.1` only. To change the port or open it to the network:

```bash
API_PORT=8080 docker compose up -d --wait            # http://127.0.0.1:8080
API_BIND=0.0.0.0 docker compose up -d --wait         # reachable from other machines
```

## The same with plain Docker

```bash
docker build -t tasks-api:1.0.0 .
docker run -d --name tasks-api -p 127.0.0.1:3000:3000 --read-only --cap-drop ALL \
  --security-opt no-new-privileges:true tasks-api:1.0.0
docker ps                      # STATUS shows (healthy) after the first passing check
docker stop tasks-api          # sends SIGTERM, the app finishes open requests and exits with code 0
docker rm tasks-api
```

## Deploy on a VPS (production)

Tested on Ubuntu 24.04.5 LTS (KVM VM, 1 vCPU, 2 GB RAM, 20 GB disk). The commands run as `root` (with another user, put `sudo` before them).

1. Check Git and Docker:

   ```bash
   git --version
   docker --version
   ```

2. Install Git and Docker Engine with the Compose plugin from the official Docker repository
   (the project needs Docker Engine 25+ and Compose 2.24+):

   ```bash
   apt-get update
   apt-get install -y git ca-certificates curl
   install -m 0755 -d /etc/apt/keyrings
   curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
   echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" > /etc/apt/sources.list.d/docker.list
   apt-get update
   apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
   docker --version && docker compose version
   ```

3. Clone the repository:

   ```bash
   git clone https://github.com/aawwad486-pixel/tasks-api1.git
   cd tasks-api1
   ```

4. Build the image:

   ```bash
   docker compose build
   ```

5. Run the container. `API_BIND=0.0.0.0` publishes port 3000 on the public network interface
   (the default is `127.0.0.1`, local only). `--wait` returns when the container is healthy:

   ```bash
   API_BIND=0.0.0.0 docker compose up -d --wait
   docker compose ps
   ```

6. Open the port in the firewall:

   ```bash
   ufw allow 22/tcp
   ufw allow 3000/tcp
   ufw --force enable
   ufw status
   ```

7. Check from another computer:

   ```bash
   curl http://159.69.64.171:3000/health
   ```

Update to the latest code:

```bash
cd tasks-api1
git pull
API_BIND=0.0.0.0 docker compose up -d --build --wait
```

Stop and remove the container: `docker compose down`. Problems met during the deployment and their fixes are in
[docs/notes.md](docs/notes.md). Screenshots of each step are in [docs/screenshots/](docs/screenshots/).

## Production URL

| What | URL |
|---|---|
| Base URL | http://159.69.64.171:3000 |
| Health check | http://159.69.64.171:3000/health |
| Tasks | http://159.69.64.171:3000/api/v1/tasks |

The API is published on IP:Port only (no domain, no HTTPS). The data is kept in memory, so it resets when the
container restarts.

## API

Base URL: `http://127.0.0.1:3000`

| Method | Path | Description | Success |
|---|---|---|---|
| GET | `/health` | Health check (used by the Docker healthcheck) | 200 |
| GET | `/api/v1/tasks` | List tasks, newest first. Query: `page` (default 1), `limit` (1-100, default 20), `done` (`true`/`false`) | 200 |
| POST | `/api/v1/tasks` | Create a task. Body: `title` (1-200 chars), `description` (optional, max 2000) | 201 |
| GET | `/api/v1/tasks/:id` | Read one task | 200 |
| PATCH | `/api/v1/tasks/:id` | Update `title`, `description` (`null` clears it) and/or `done` | 200 |
| DELETE | `/api/v1/tasks/:id` | Delete a task | 200 |

### Examples

```bash
# Create
curl -X POST http://127.0.0.1:3000/api/v1/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"Write the Dockerfile","description":"multi-stage, non-root"}'

# List (only open tasks, 10 per page)
curl 'http://127.0.0.1:3000/api/v1/tasks?done=false&limit=10'

# Mark as done (use the id from the create response)
curl -X PATCH http://127.0.0.1:3000/api/v1/tasks/<id> \
  -H 'Content-Type: application/json' -d '{"done":true}'

# Delete
curl -X DELETE http://127.0.0.1:3000/api/v1/tasks/<id>
```

### Response format

Success, one task (create, read, update):

```json
{
  "state": true,
  "message": "success",
  "data": {
    "id": "a4ff338f-474d-4ef8-8978-afbdf1941915",
    "title": "Write the Dockerfile",
    "description": "multi-stage, non-root",
    "done": false,
    "createdAt": "2026-10-31T11:38:46.920Z",
    "updatedAt": "2026-10-31T11:38:46.920Z"
  }
}
```

Success, the list (`GET /api/v1/tasks`):

```json
{
  "state": true,
  "message": "success",
  "data": {
    "items": [ { "id": "...", "title": "...", "description": null, "done": false, "createdAt": "...", "updatedAt": "..." } ],
    "pageInfo": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
  }
}
```

`DELETE` answers 200 with `"data": { "id": "<the deleted id>" }`.

Error (the same shape for every error):

```json
{
  "state": false,
  "message": "failed",
  "data": {
    "arMessage": "المهمة غير موجودة",
    "enMessage": "The task was not found",
    "errorCode": 1001,
    "details": { "id": "..." },
    "requestId": "5611b41a-9cb2-4cfe-a222-b3c95cd5cd1a"
  }
}
```

| errorCode | HTTP | Meaning |
|---|---|---|
| 1000 | 400 | The request data is not valid (`details` lists each field) |
| 1001 | 404 | The task was not found |
| 1002 | 404 | The route was not found |
| 1003 | 400 | The request body is not valid JSON |
| 1004 | 429 | Too many requests (rate limit on `/api`) |
| 1005 | 413 | The request body is larger than 100 KB |
| 1006 | 415 | The body is not JSON (send `Content-Type: application/json`), or its character set is not supported |
| 1007 | 400 | The request is not valid (for example a path that cannot be decoded) |
| 1999 | 500 | Internal error (details are logged, never sent to the client) |

Every response has an `X-Request-Id` header. Send your own `X-Request-Id` to trace a request in the logs:
each API request writes one JSON log line with the request id, method, path, status and duration
(`docker compose logs api`). `/health` is logged at `debug` level only, because the healthcheck calls it often.
Your own id is kept when it has 1 to 64 characters from `A-Z a-z 0-9 . _ -`; any other value is replaced
with a new UUID.

## Configuration

Copy `.env.example` to `.env` to change a value. `pnpm dev`, `pnpm start` and Docker Compose read it; for plain
`docker run`, add `--env-file .env`. `.env` is ignored by git and by Docker, so it never goes into the image.

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Port the app listens on. Compose keeps it at 3000 inside the container |
| `NODE_ENV` | `production` in the image | `development`, `test` or `production`. Compose keeps `production` |
| `LOG_LEVEL` | `info` | `error`, `warn`, `info`, `http`, `verbose`, `debug` or `silly` |
| `RATE_LIMIT_PER_MINUTE` | `120` | Requests per client IP per minute on `/api` |
| `TRUST_PROXY` | `0` | Number of reverse proxies in front of the app (nginx, a load balancer). Set it to 1 behind one proxy, so the rate limit sees the real client IP. With 0, the first request that carries `X-Forwarded-For` writes one warning to the log |

Shell variables read by `docker-compose.yml`: `API_PORT` (host port, default 3000) and `API_BIND` (host address,
default `127.0.0.1`). An invalid value stops the app at start with a clear message, for example
`Invalid environment configuration: PORT: ...`. Under Compose the container then restarts again and again, and
`docker compose up --wait` reports it as not healthy: read the message with `docker compose logs api`.

## Docker details

**Dockerfile stages**

1. `deps`: installs the production dependencies only (`pnpm install --prod --frozen-lockfile`).
2. `build`: installs all dependencies and compiles TypeScript to `dist/`.
3. `runtime`: copies only `node_modules` (production), `dist/` and `package.json` into a clean base image.
   No compiler, no tests, no source code. Image size: about 183 MB.

**Security**

- Base image pinned by version and digest, so every build starts from the same image.
- `USER node`: the process runs as uid 1000, not root. The app files belong to root, so the process cannot
  change its own code.
- Compose adds `read_only: true`, `cap_drop: [ALL]`, `no-new-privileges`, `init: true` (correct signal handling)
  and a 256 MB memory limit.
- `helmet` security headers, a 100 KB body limit, a rate limit on `/api`, strict validation that rejects unknown
  fields.

**Healthcheck**

The check runs `node -e "fetch('http://127.0.0.1:' + PORT + '/health')..."` every 15 seconds (it follows `PORT`). It uses the fetch built
into Node.js, so the image needs no `curl` or `wget`. After 3 failed checks the container is `unhealthy`.
During the 10-second start period, Compose checks every 2 seconds (`start_interval`), so
`docker compose up --wait` returns as soon as the app answers. The same check is in the `Dockerfile`
(for plain `docker run`) and in `docker-compose.yml`.

## Local development (without Docker)

```bash
corepack enable
pnpm install
pnpm dev          # starts with reload on http://127.0.0.1:3000
pnpm test         # tests + coverage report (fails under 95% lines)
pnpm lint         # ESLint
pnpm typecheck    # TypeScript, strict mode
pnpm format       # Prettier (pnpm format:check only checks)
pnpm build        # compiles to dist/
pnpm start        # runs dist/index.js (reads .env if it exists)
```

## Project structure

```
.
├── .github/workflows/ci.yml   # CI: type check, lint, tests, Docker build + health (manual run only)
├── src/
│   ├── index.ts               # starts the server, graceful shutdown on SIGTERM / SIGINT
│   ├── app.ts                 # Express app: middleware, routes, error handling
│   ├── core/                  # config (env validation with zod), logger (JSON to stdout)
│   ├── apps/
│   │   ├── health/            # GET /health
│   │   └── v1/tasks/          # routes, controllers, services, @types (zod schemas)
│   └── shared/                # errors (codes + AR/EN messages), middlewares, response helpers
├── tests/                     # Vitest + supertest
├── docs/screenshots/          # screenshots of a real run
├── Dockerfile
├── .dockerignore
├── docker-compose.yml
└── .env.example
```

## CI

`.github/workflows/ci.yml` runs only when started by hand (Actions tab > CI > Run workflow, or
`gh workflow run ci.yml`). It runs the type check, the linter and the tests, then builds the image with Compose,
waits for a healthy container and calls the API.

## Commits

The history uses Conventional Commits: `feat:`, `fix:`, `test:`, `build:`, `ci:`, `docs:`, `chore:` and `style:`.

## Publish to your GitHub

The ZIP holds the full git history. To put it on GitHub:

```bash
unzip tasks-api.zip && cd tasks-api
git log --oneline                     # the full history, step by step

# Create an EMPTY repository on GitHub first (no README, no .gitignore, no licence), then:
git remote add origin https://github.com/<your-user>/<your-repo>.git
git push -u origin main
```

GitHub links each commit to your account through the author email (your GitHub noreply address).
If GitHub refuses to accept `.github/workflows/ci.yml`, the token you push with needs the workflow permission
(classic token: `workflow` scope; fine-grained token: "Workflows: Read and write"), or push over SSH.
