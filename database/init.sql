-- DocuChain PostgreSQL Initialization Script
-- Runs automatically on first container initialization.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Schema tables will be managed by SQLAlchemy / migrations in subsequent phases.
