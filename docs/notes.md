# Deployment notes

Deployment of the Tasks API on a VPS with Git and Docker, published on IP:Port.

## Server

| Item | Value |
|---|---|
| Provider | KVM virtual machine on a dedicated server (Hetzner, Germany) |
| Plan | 1 vCPU, 2 GB RAM, 20 GB disk |
| Operating system | Ubuntu 24.04.5 LTS |
| Public IP | 159.69.64.171 |
| Port | 3000 (TCP) |
| Docker | 29.10.1 |
| Docker Compose | v5.8.1 |
| Git | 2.43.0 |
| Date | 2026-12-05 |

## Problems and fixes

### 1. The recommended platform was not available

- **Problem:** `run.claw.cloud` (ClawCloud Run) did not answer: on 2026-12-01 the name had no DNS record, and
  the ClawCloud site lists only paid VPS and game servers.
- **Fix:** the project was deployed on another VPS: KVM virtual machine on a dedicated server (Hetzner, Germany). The steps are the same on any Ubuntu VPS.

### 2. The image did not build: the `src` folder was missing

- **Problem:** the first version of the repository had no `src/` and `tests/` folders. `docker build` stopped at
  `COPY src ./src` with `"/src": not found`.
- **Fix:** the two folders were uploaded to the repository. After that the build finished with no error.

### 3. Docker Engine 25+ and Compose 2.24+ are needed

- **Problem:** the healthcheck uses `start_interval` (Docker Engine 25+) and `docker-compose.yml` uses
  `env_file` with `required: false` (Compose 2.24+). An older Docker from the operating system packages can refuse them.
- **Fix:** Docker was installed from the official Docker apt repository (Engine 29.10.1,
  Compose v5.8.1).

### 4. The port was local only

- **Problem:** `docker-compose.yml` publishes the port on `127.0.0.1` by default, so the API answered on the server
  but not from the internet.
- **Fix:** the container is started with `API_BIND=0.0.0.0 docker compose up -d --wait`. No file was changed.

### 5. The firewall

- **Problem:** a server open to the internet needs a firewall, and the firewall must not close SSH or the API port.
- **Fix:** `ufw` allows only SSH (22) and the API port (3000/tcp), then it is enabled.

## Good to know

- The container restarts by itself after a server reboot (`restart: unless-stopped`).
- The data is in memory, so it resets when the container restarts.
- Logs: `docker compose logs -f api`. State and health: `docker compose ps`.
- Docker writes its own firewall rules for a published port, and these rules come before the `ufw` rules. So a port
  published as `0.0.0.0:<port>` is open even if `ufw` does not allow it. To close the API, stop the container or
  publish it on `127.0.0.1` (the default of `API_BIND`). Do not rely on `ufw` alone.
