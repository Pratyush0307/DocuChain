# DocuChain — Setup & Startup Guide

## 1. Prerequisites
- **Windows 11 + WSL2 (`Ubuntu-24.04`) + Docker Desktop** (WSL2 integration enabled)
- **Node.js** `v24.14.0` / **npm** `11.9.0`
- **Python** `3.11.8`
- **Hyperledger Fabric** `v2.5.16` & **Fabric CA** `v1.5.17` (binaries & images in `blockchain/fabric-samples/`)

---

## 2. Environment Configuration
Create `.env` files from their `.env.example` templates (never commit `.env` files):
- Root `.env` (optional override for `POSTGRES_PORT=5433`)
- `backend/.env` (`DATABASE_URL=postgresql+psycopg://docuchain_user:docuchain_dev_password@localhost:5433/docuchain`, `JWT_SECRET_KEY`, `FABRIC_SERVICE_URL=http://localhost:4000`)
- `fabric-service/.env` (pointing `FABRIC_TLS_CERT_PATH`, `FABRIC_CERT_PATH`, and `FABRIC_KEY_PATH` to the active `Org1MSP` credentials in `blockchain/fabric-samples/test-network/organizations/`)

---

## 3. Startup Order

### Step 1: Start PostgreSQL 16
```powershell
docker compose up -d postgres
```
*(Uses host port `5433` by default to avoid conflicts with local Windows PostgreSQL on `5432`.)*

### Step 2: Start Hyperledger Fabric Network & Deploy `docuchain` (WSL2)
```bash
cd /home/pratyush/DocuChain/blockchain/fabric-samples/test-network
./network.sh up createChannel -c mychannel -ca
./network.sh deployCC -ccn docuchain -ccp ../../chaincode/docuchain -ccl javascript -c mychannel
```

### Step 3: Start Node.js Fabric Gateway Service
```powershell
cd fabric-service
npm start
```

### Step 4: Start FastAPI Backend
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### Step 5: Start React Frontend
```powershell
cd frontend
npm run dev
```
Open `http://localhost:5173`.
