const dotenv = require('dotenv');

dotenv.config();

const fabricConfig = {
  port: Number(process.env.PORT) || 4000,
  channelName: process.env.FABRIC_CHANNEL_NAME || 'mychannel',
  chaincodeName: process.env.FABRIC_CHAINCODE_NAME || 'docuchain',
  mspId: process.env.FABRIC_MSP_ID || '',
  peerEndpoint: process.env.FABRIC_PEER_ENDPOINT || '',
  peerHostAlias: process.env.FABRIC_PEER_HOST_ALIAS || '',
  tlsCertPath: process.env.FABRIC_TLS_CERT_PATH || '',
  certPath: process.env.FABRIC_CERT_PATH || '',
  keyPath: process.env.FABRIC_KEY_PATH || '',
};

/**
 * Checks whether all required Hyperledger Fabric connection settings are provided.
 * Does not generate or assume fake certificates, wallets, or profiles.
 */
function isFabricConfigured() {
  return Boolean(
    fabricConfig.mspId &&
      fabricConfig.peerEndpoint &&
      fabricConfig.tlsCertPath &&
      fabricConfig.certPath &&
      fabricConfig.keyPath
  );
}

module.exports = {
  fabricConfig,
  isFabricConfigured,
};
