const { getGatewayStatus } = require('../services/gatewayService');

function registerDocumentPlaceholder(_req, res) {
  const status = getGatewayStatus();
  return res.status(501).json({
    error: 'NOT_IMPLEMENTED',
    message: 'Fabric document registration is not wired yet.',
    fabric: status,
  });
}

function verifyDocumentPlaceholder(_req, res) {
  const status = getGatewayStatus();
  return res.status(501).json({
    error: 'NOT_IMPLEMENTED',
    message: 'Fabric document verification is not wired yet.',
    fabric: status,
  });
}

function getDocumentPlaceholder(_req, res) {
  const status = getGatewayStatus();
  return res.status(501).json({
    error: 'NOT_IMPLEMENTED',
    message: 'Fabric document query is not wired yet.',
    fabric: status,
  });
}

module.exports = {
  registerDocumentPlaceholder,
  verifyDocumentPlaceholder,
  getDocumentPlaceholder,
};
