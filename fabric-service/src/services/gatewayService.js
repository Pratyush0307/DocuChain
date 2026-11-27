const fs = require('node:fs/promises');
const crypto = require('node:crypto');
const grpc = require('@grpc/grpc-js');
const { connect, signers } = require('@hyperledger/fabric-gateway');
const { fabricConfig, isFabricConfigured } = require('../config/fabricConfig');

/**
 * Reports configuration metadata without exposing private key paths or MSP credentials.
 */
function getGatewayStatus() {
  const configured = isFabricConfigured();
  return {
    configured,
    connected: false,
    channelName: fabricConfig.channelName,
    chaincodeName: fabricConfig.chaincodeName,
    contractName: fabricConfig.contractName,
    message: configured
      ? 'Fabric Gateway credentials detected.'
      : 'Hyperledger Fabric network identity and certificates are not configured yet (pending).',
  };
}

/**
 * Opens a @hyperledger/fabric-gateway connection using @grpc/grpc-js and
 * ensures graceful disconnection after the operation completes.
 */
async function withContract(callback) {
  if (!isFabricConfigured()) {
    const err = new Error('Hyperledger Fabric network is not configured yet.');
    err.statusCode = 503;
    throw err;
  }

  const tlsRootCert = await fs.readFile(fabricConfig.tlsCertPath);
  const credentials = await fs.readFile(fabricConfig.certPath);
  const privateKeyPem = await fs.readFile(fabricConfig.keyPath);

  const tlsCredentials = grpc.credentials.createSsl(tlsRootCert);
  const client = new grpc.Client(fabricConfig.peerEndpoint, tlsCredentials, {
    ...(fabricConfig.peerHostAlias
      ? { 'grpc.ssl_target_name_override': fabricConfig.peerHostAlias }
      : {}),
  });

  const privateKey = crypto.createPrivateKey(privateKeyPem);
  const gateway = connect({
    client,
    identity: { mspId: fabricConfig.mspId, credentials },
    signer: signers.newPrivateKeySigner(privateKey),
  });

  try {
    const network = gateway.getNetwork(fabricConfig.channelName);
    const contract = network.getContract(fabricConfig.chaincodeName, fabricConfig.contractName);
    return await callback(contract);
  } finally {
    gateway.close();
    client.close();
  }
}

/**
 * Verifies real Gateway + peer + chaincode connectivity by evaluating a read-only query.
 */
async function checkLiveConnectivity() {
  const base = getGatewayStatus();
  if (!base.configured) {
    return base;
  }

  try {
    await withContract(async (contract) => {
      await contract.evaluateTransaction('getDocument', '__health_probe__');
    });
    return {
      ...base,
      connected: true,
      message: 'Connected to Hyperledger Fabric peer and docuchain contract.',
    };
  } catch (err) {
    return {
      ...base,
      connected: false,
      message: `Fabric Gateway configured, but ledger query failed: ${err.message}`,
    };
  }
}

function parseGatewayJson(resultBytes) {
  return JSON.parse(Buffer.from(resultBytes).toString('utf8'));
}

async function submitRegisterDocument(documentId, documentHash, issuerId, documentType) {
  return withContract(async (contract) => {
    const res = await contract.submitTransaction(
      'registerDocument',
      documentId,
      documentHash,
      issuerId,
      documentType
    );
    return parseGatewayJson(res);
  });
}

async function evaluateVerifyDocument(documentId, submittedHash) {
  return withContract(async (contract) => {
    const res = await contract.evaluateTransaction('verifyDocument', documentId, submittedHash);
    return parseGatewayJson(res);
  });
}

async function evaluateGetDocument(documentId) {
  return withContract(async (contract) => {
    const res = await contract.evaluateTransaction('getDocument', documentId);
    return parseGatewayJson(res);
  });
}

async function evaluateGetDocumentHistory(documentId) {
  return withContract(async (contract) => {
    const res = await contract.evaluateTransaction('getDocumentHistory', documentId);
    return parseGatewayJson(res);
  });
}

async function submitRevokeDocument(documentId, reason) {
  return withContract(async (contract) => {
    const res = await contract.submitTransaction('revokeDocument', documentId, reason);
    return parseGatewayJson(res);
  });
}

module.exports = {
  getGatewayStatus,
  checkLiveConnectivity,
  submitRegisterDocument,
  evaluateVerifyDocument,
  evaluateGetDocument,
  evaluateGetDocumentHistory,
  submitRevokeDocument,
};
