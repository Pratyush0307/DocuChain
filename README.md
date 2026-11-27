# DocuChain — Blockchain-Based Document Integrity Verification System

DocuChain is a document integrity verification platform built with **Hyperledger Fabric 2.5**, **FastAPI**, **React + TypeScript**, and **PostgreSQL**.

> **Design Principle:** The blockchain stores only SHA-256 document fingerprints and verification metadata. Original document files remain in off-chain storage.

---

## Architecture Summary

- **Frontend (`frontend/`)**: Enterprise cybersecurity-themed React + TypeScript + Vite + Tailwind CSS dashboard for issuers, verifiers, and audit history.
- **Backend (`backend/`)**: Python FastAPI service handling authentication, chunked SHA-256 hashing (`hashlib`), off-chain metadata persistence in PostgreSQL, and orchestration with the Fabric Gateway service.
- **Fabric Gateway Service (`fabric-service/`)**: Node.js Express service integrating `@hyperledger/fabric-gateway` and `@grpc/grpc-js` to submit and evaluate chaincode transactions.
- **Chaincode (`blockchain/chaincode/docuchain/`)**: Hyperledger Fabric JavaScript smart contract (`DocuChainContract`) using `fabric-contract-api`.
- **Database (`database/` & `docker-compose.yml`)**: PostgreSQL 16 running via Docker Compose with persistent volume storage.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS v4, React Router, Axios, Lucide React |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, SQLAlchemy 2.x, psycopg, Pydantic Settings, python-jose, passlib, pytest |
| **Blockchain** | Hyperledger Fabric 2.5, JavaScript Chaincode (`fabric-contract-api`), Node.js, `@hyperledger/fabric-gateway`, `@grpc/grpc-js` |
| **Database & Infra** | PostgreSQL 16 (Docker Compose), Docker Desktop (WSL2), Git |

---

## Folder Structure

```text
DocuChain/
├── frontend/                  # React + TypeScript + Vite + Tailwind UI
├── backend/                   # FastAPI application + Python venv
├── fabric-service/            # Node.js Fabric Gateway microservice
├── blockchain/
│   ├── chaincode/docuchain/   # JavaScript chaincode (DocuChainContract)
│   └── fabric-samples/        # Reserved for Hyperledger Fabric network setup
├── database/                  # PostgreSQL initialization scripts (init.sql)
├── documentation/             # Project documentation
├── tests/                     # Cross-service / integration tests
├── docker-compose.yml         # PostgreSQL 16 service definition
├── .env.example               # Root environment template
├── .gitignore                 # Ignores secrets, keys, certs, venv, node_modules
└── README.md
```

---

## Prerequisites

- **Node.js** (v20+ / v24+ tested) and **npm**
- **Python 3.11+**
- **Docker Desktop** with WSL2 integration enabled
- **Git**

---

## Installation & Setup

### 1. Environment Variables
Copy the `.env.example` files to `.env` in the root, `frontend/`, `backend/`, and `fabric-service/` directories and update credentials as needed for local development.

### 2. Frontend
```bash
cd frontend
npm install
```

### 3. Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 4. Fabric Service
```bash
cd fabric-service
npm install
```

### 5. Chaincode Dependencies
```bash
cd blockchain/chaincode/docuchain
npm install
```

---

## Running the Project

### Start PostgreSQL (Docker Compose)
```bash
docker compose up -d postgres
```

### Start FastAPI Backend
```bash
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
Health check: `http://localhost:8000/health` and `http://localhost:8000/api/v1/health`

### Start Fabric Gateway Service
```bash
cd fabric-service
npm start
```
Health check: `http://localhost:4000/health`

### Start Frontend
```bash
cd frontend
npm run dev
```
Open: `http://localhost:5173`

---

## Current Implementation Status

### Implemented (Phase 1 & Phase 2 Code)
- Complete repository folder structure and `.gitignore` security rules.
- Frontend React + TypeScript + Vite + Tailwind CSS layout, navigation, and pages (`Dashboard`, `RegisterDocument`, `VerifyDocument`, `DocumentHistory`, `Login`) using clearly labelled mock data.
- FastAPI application with `/`, `/health`, `/api/v1/health`, CORS, modular route stubs, Pydantic Settings, and chunked SHA-256 hashing service (`app/services/hashing.py`).
- Node.js `fabric-service` Express server with `/health`, `@hyperledger/fabric-gateway` + `@grpc/grpc-js` connection wrapper, and explicit pending-credentials reporting.
- Full `DocuChainContract` chaincode (`registerDocument`, `verifyDocument`, `getDocument`, `getDocumentHistory`, `revokeDocument`) with role/MSP authorization, composite keys, Fabric events, and automated `node --test` unit tests.
- Phase 2 blockchain documentation in `documentation/` (`FABRIC_SETUP.md`, `CHAINCODE.md`, `BLOCKCHAIN_ARCHITECTURE.md`, `BLOCKCHAIN_TESTING.md`).
- Docker Compose configuration for PostgreSQL 16 with health check and persistent volume.

### Pending Runtime / Next Phases
- Start Docker Desktop + WSL2 (`Ubuntu-24.04`) to install `fabric-samples` (Fabric 2.5.16 / CA 1.5.17), launch `mychannel`, deploy `docuchain`, and execute live ledger tests.
- PostgreSQL SQLAlchemy models, Alembic migrations, and JWT issuer authentication.
- End-to-end frontend-to-backend-to-Fabric integration.
