# Deployment Notes — tasks-api

## Environment & Infrastructure
- **OS:** Ubuntu 24.04.5 LTS
- **Public IP:** 159.69.64.171
- **Application Port:** 3000
- **Runtime:** Containerized Node.js / TypeScript REST API deployed via Docker

## Challenges & Resolutions
1. **Repository & Screenshot Organization:**
   - **Challenge:** Uploaded deployment screenshots initially landed in the repository root rather than under `docs/screenshots/`.
   - **Resolution:** Moved all 10 screenshots (`1.png` through `10.png`) into `docs/screenshots/` and documented deployment notes in `docs/notes.md`.

2. **Container & Port Verification:**
   - **Challenge:** Ensuring the Dockerized service runs cleanly on the VPS and responds externally on port `3000`.
   - **Resolution:** Verified service health and endpoint responsiveness against `http://159.69.64.171:3000/health` (documented in `docs/screenshots/10.png`).
