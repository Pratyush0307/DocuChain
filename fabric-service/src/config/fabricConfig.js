const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const fabricConfig = {
  port: Number(process.env.PORT) || 4000,
  channelName: process.env.FABRIC_CHANNEL_NAME || 'mychannel',
  chaincodeName: process.env.FABRIC_CHAINCODE_NAME || 'docuchain',
  contractName: process.env.FABRIC_CONTRACT_NAME || 'DocuChainContract',
  mspId: process.env.FABRIC_MSP_ID || '',
  peerEndpoint: process.env.FABRIC_PEER_ENDPOINT || '',
  peerHostAlias: process.env.FABRIC_PEER_HOST_ALIAS || '',
  tlsCertPath: process.env.FABRIC_TLS_CERT_PATH || '',
  certPath: process.env.FABRIC_CERT_PATH || '',
  keyPath: process.env.FABRIC_KEY_PATH || '',
};

/**
 * Checks whether required Fabric Gateway settings and credential files exist on disk.
 * Never fabricates certificates, identities, or connection profiles.
 */
function isFabricConfigured() {
  const hasValues = Boolean(
    fabricConfig.mspId &&
      fabricConfig.peerEndpoint &&
      fabricConfig.tlsCertPath &&
      fabricConfig.certPath &&
      fabricConfig.keyPath
  );
  if (!hasValues) {
    return false;
  }

  return (
    fs.existsSync(fabricConfig.tlsCertPath) &&
    fs.existsSync(fabricConfig.certPath) &&
    fs.existsSync(fabricConfig.keyPath)
  );
}

module.exports = {
  fabricConfig,
  isFabricConfigured,
};
