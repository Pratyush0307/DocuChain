const { fabricConfig, isFabricConfigured } = require('../config/fabricConfig');

/**
 * Gateway service placeholder for @hyperledger/fabric-gateway and @grpc/grpc-js.
 * Reports actual configuration status without returning fabricated ledger results.
 */
function getGatewayStatus() {
  const configured = isFabricConfigured();
  return {
    configured,
    connected: false,
    channelName: fabricConfig.channelName,
    chaincodeName: fabricConfig.chaincodeName,
    message: configured
      ? 'Fabric configuration detected; gateway connection will be initialized in the blockchain phase.'
      : 'Hyperledger Fabric is not configured yet.',
  };
}

async function submitRegisterDocument() {
  throw new Error('Hyperledger Fabric is not configured yet.');
}

async function evaluateVerifyDocument() {
  throw new Error('Hyperledger Fabric is not configured yet.');
}

module.exports = {
  getGatewayStatus,
  submitRegisterDocument,
  evaluateVerifyDocument,
};
