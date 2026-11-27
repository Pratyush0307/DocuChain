# DocuChain — Known Limitations & Security Notes

1. **Development Seed Accounts**: On an empty `users` table, `backend/app/main.py` seeds `issuer@docuchain.local`, `verifier@docuchain.local`, and `admin@docuchain.local` using `DOCUCHAIN_DEV_SEED_PASSWORD` (default `DocuChain@2026`). Disable or change this before any non-local deployment.
2. **Fabric Gateway Identity Mapping**: `fabric-service` currently uses a single configured `Org1MSP` Admin X.509 identity for Gateway transactions while RBAC is enforced at the FastAPI JWT layer. Production multi-org deployments should enroll per-user/per-role X.509 certificates with `role=ISSUER|VERIFIER|ADMIN` attributes via Fabric CA.
3. **PostgreSQL Port**: Configured to `5433` by default in `docker-compose.yml` to avoid colliding with a local Windows PostgreSQL instance on `5432`.
4. **Dual Project Directories**: Keep `d:\Study\4th year\BFWHF\DocuChain` and `/home/pratyush/DocuChain` synchronized if running Fabric scripts in WSL2 and services on Windows.
5. **UI Browser E2E**: Frontend TypeScript + Vite build and all backend/Fabric API flows are verified; interactive browser click-through was not separately automated via Playwright/Selenium.
