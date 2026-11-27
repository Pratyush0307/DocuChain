const {
  submitRegisterDocument,
  evaluateVerifyDocument,
  evaluateGetDocument,
  evaluateGetDocumentHistory,
  submitRevokeDocument,
} = require('../services/gatewayService');

function mapChaincodeError(err) {
  const detailsMsg = Array.isArray(err?.details) && err.details.length > 0
    ? err.details.map((d) => d.message).join('; ')
    : err?.message || 'Fabric gateway operation failed.';

  if (err?.statusCode) {
    return { status: err.statusCode, message: detailsMsg };
  }
  if (/Duplicate document/i.test(detailsMsg)) {
    return { status: 409, message: detailsMsg };
  }
  if (/not found/i.test(detailsMsg)) {
    return { status: 404, message: detailsMsg };
  }
  if (/Unauthorized/i.test(detailsMsg)) {
    return { status: 403, message: detailsMsg };
  }
  if (/Invalid argument|Invalid state/i.test(detailsMsg)) {
    return { status: 400, message: detailsMsg };
  }
  if (/not configured/i.test(detailsMsg)) {
    return { status: 503, message: detailsMsg };
  }
  return { status: 502, message: detailsMsg };
}

async function registerDocument(req, res) {
  const { documentId, documentHash, issuerId, documentType } = req.body || {};
  if (!documentId || !documentHash || !issuerId || !documentType) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'documentId, documentHash, issuerId, and documentType are required.',
    });
  }

  try {
    const result = await submitRegisterDocument(documentId, documentHash, issuerId, documentType);
    return res.status(201).json(result);
  } catch (err) {
    const mapped = mapChaincodeError(err);
    return res.status(mapped.status).json({ error: 'FABRIC_ERROR', message: mapped.message });
  }
}

async function verifyDocument(req, res) {
  const { documentId, submittedHash } = req.body || {};
  if (!documentId || !submittedHash) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'documentId and submittedHash are required.',
    });
  }

  try {
    const result = await evaluateVerifyDocument(documentId, submittedHash);
    return res.status(200).json(result);
  } catch (err) {
    const mapped = mapChaincodeError(err);
    return res.status(mapped.status).json({ error: 'FABRIC_ERROR', message: mapped.message });
  }
}

async function getDocument(req, res) {
  const { documentId } = req.params;
  try {
    const result = await evaluateGetDocument(documentId);
    if (result && result.found === false) {
      return res.status(404).json(result);
    }
    return res.status(200).json(result);
  } catch (err) {
    const mapped = mapChaincodeError(err);
    return res.status(mapped.status).json({ error: 'FABRIC_ERROR', message: mapped.message });
  }
}

async function getDocumentHistory(req, res) {
  const { documentId } = req.params;
  try {
    const result = await evaluateGetDocumentHistory(documentId);
    return res.status(200).json(result);
  } catch (err) {
    const mapped = mapChaincodeError(err);
    return res.status(mapped.status).json({ error: 'FABRIC_ERROR', message: mapped.message });
  }
}

async function revokeDocument(req, res) {
  const { documentId } = req.params;
  const { reason } = req.body || {};
  if (!reason) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'reason is required to revoke a document.',
    });
  }

  try {
    const result = await submitRevokeDocument(documentId, reason);
    return res.status(200).json(result);
  } catch (err) {
    const mapped = mapChaincodeError(err);
    return res.status(mapped.status).json({ error: 'FABRIC_ERROR', message: mapped.message });
  }
}

module.exports = {
  registerDocument,
  verifyDocument,
  getDocument,
  getDocumentHistory,
  revokeDocument,
};
