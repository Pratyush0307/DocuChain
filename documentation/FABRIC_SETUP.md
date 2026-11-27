# Hyperledger Fabric Network Setup Guide

This guide documents how to install, start, stop, and restart the Hyperledger Fabric 2.5.16 test network inside **Ubuntu (WSL2)** with **Docker Desktop** integration.

> **Current Status:** `blockchain/fabric-samples/` is reserved and empty. Docker Desktop was stopped during the Phase 2 setup check, so live network installation and startup must be run in WSL2 once Docker Desktop is running.

---

## 1. Prerequisites

1. **Docker Desktop** running on Windows 11 with **WSL2 integration** enabled for `Ubuntu-24.04`.
2. **Do not** install a second Docker Engine inside WSL2.
3. Verify Docker is reachable inside Ubuntu WSL2:
   ```bash
   docker --version
   docker ps
   ```

---

## 2. Install Fabric 2.5.16 & Fabric CA 1.5.17

Run inside Ubuntu WSL2 from the `DocuChain/blockchain` directory:

```bash
cd /mnt/d/Study/4th\ year/BFWHF/DocuChain/blockchain
curl -sSLO https://raw.githubusercontent.com/hyperledger/fabric/main/scripts/install-fabric.sh
chmod +x install-fabric.sh
./install-fabric.sh --fabric-version 2.5.16 --ca-version 1.5.17 binary docker samples
```

This populates `blockchain/fabric-samples/bin/`, `blockchain/fabric-samples/config/`, and `blockchain/fabric-samples/test-network/`, and pulls the matching Fabric 2.5.16 and Fabric CA 1.5.17 Docker images.

---

## 3. Start Network, Enable CA & Create Channel `mychannel`

```bash
cd /mnt/d/Study/4th\ year/BFWHF/DocuChain/blockchain/fabric-samples/test-network
./network.sh up createChannel -c mychannel -ca
```

Verify running containers and channel membership:

```bash
docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}"
export PATH=${PWD}/../bin:$PATH
export FABRIC_CFG_PATH=${PWD}/../config/
export CORE_PEER_TLS_ENABLED=true
export CORE_PEER_LOCALMSPID="Org1MSP"
export CORE_PEER_TLS_ROOTCERT_FILE=${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=${PWD}/organizations/peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp
export CORE_PEER_ADDRESS=localhost:7051
peer channel list
peer channel getinfo -c mychannel
```

---

## 4. Deploy `docuchain` Chaincode

From `blockchain/fabric-samples/test-network`:

```bash
./network.sh deployCC -ccn docuchain -ccp ../../chaincode/docuchain -ccl javascript -c mychannel
```

Verify committed chaincode definition:

```bash
peer lifecycle chaincode querycommitted --channelID mychannel --name docuchain
```

---

## 5. Stop and Restart the Network

**Stop and clean up the test network:**
```bash
cd /mnt/d/Study/4th\ year/BFWHF/DocuChain/blockchain/fabric-samples/test-network
./network.sh down
```

**Restart from scratch and redeploy:**
```bash
./network.sh up createChannel -c mychannel -ca
./network.sh deployCC -ccn docuchain -ccp ../../chaincode/docuchain -ccl javascript -c mychannel
```
