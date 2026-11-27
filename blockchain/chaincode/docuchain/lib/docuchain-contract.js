'use strict';

const { Contract } = require('fabric-contract-api');

const SHA256_HEX_REGEX = /^[a-fA-F0-9]{64}$/;
const DOC_KEY_PREFIX = 'doc';

const ROLES = {
  ISSUER: 'ISSUER',
  VERIFIER: 'VERIFIER',
  ADMIN: 'ADMIN',
};

const STATUS = {
  ACTIVE: 'ACTIVE',
  REVOKED: 'REVOKED',
};

/**
 * DocuChainContract manages SHA-256 document fingerprints, verification,
 * revocation, and audit history on Hyperledger Fabric 2.5.
 * Original document files are never stored on-chain.
 */
class DocuChainContract extends Contract {
  constructor() {
    super('DocuChainContract');
  }

  _validateNonEmpty(value, fieldName) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`Invalid argument: '${fieldName}' must be a non-empty string.`);
    }
    return value.trim();
  }

  _validateHash(documentHash, fieldName = 'documentHash') {
    const clean = this._validateNonEmpty(documentHash, fieldName);
    if (!SHA256_HEX_REGEX.test(clean)) {
      throw new Error(
        `Invalid argument: '${fieldName}' must be a 64-character SHA-256 hex digest.`
      );
    }
    return clean.toLowerCase();
  }

  _getDocumentKey(ctx, documentId) {
    return ctx.stub.createCompositeKey(DOC_KEY_PREFIX, [documentId]);
  }

  _getTxTimestampISO(ctx) {
    const ts = ctx.stub.getTxTimestamp();
    const seconds = Number(ts.seconds?.low ?? ts.seconds ?? 0);
    const nanos = Number(ts.nanos ?? 0);
    const millis = seconds * 1000 + Math.floor(nanos / 1e6);
    return new Date(millis).toISOString();
  }

  _getCallerContext(ctx) {
    const mspId = ctx.clientIdentity.getMSPID();
    const clientId = ctx.clientIdentity.getID();
    const roleAttr = ctx.clientIdentity.getAttributeValue('role');
    const role = roleAttr ? roleAttr.trim().toUpperCase() : null;
    return { mspId, clientId, role };
  }

  /**
   * Enforces role-based access control using X.509 certificate 'role' attribute
   * when present, with safe MSP fallback for standard test-network identities.
   */
  _assertAuthorized(ctx, allowedRoles, allowedFallbackMsps = null) {
    const caller = this._getCallerContext(ctx);
    if (!caller.mspId || !caller.clientId) {
      throw new Error('Unauthorized: Missing authenticated Fabric client identity.');
    }

    if (caller.role) {
      if (!allowedRoles.includes(caller.role)) {
        throw new Error(
          `Unauthorized: Role '${caller.role}' is not permitted. Required: ${allowedRoles.join(', ')}.`
        );
      }
      return caller;
    }

    if (Array.isArray(allowedFallbackMsps) && !allowedFallbackMsps.includes(caller.mspId)) {
      throw new Error(
        `Unauthorized: MSP '${caller.mspId}' is not permitted for this operation without a certificate role attribute.`
      );
    }

    return caller;
  }

  async _readDocumentRecord(ctx, documentId) {
    const key = this._getDocumentKey(ctx, documentId);
    const data = await ctx.stub.getState(key);
    if (!data || data.length === 0) {
      return null;
    }
    return JSON.parse(data.toString('utf8'));
  }

  /**
   * Registers a new document SHA-256 fingerprint on the ledger.
   * Permission: ISSUER (or ADMIN).
   */
  async registerDocument(ctx, documentId, documentHash, issuerId, documentType) {
    const cleanId = this._validateNonEmpty(documentId, 'documentId');
    const cleanHash = this._validateHash(documentHash, 'documentHash');
    const cleanIssuerId = this._validateNonEmpty(issuerId, 'issuerId');
    const cleanType = this._validateNonEmpty(documentType, 'documentType');

    const caller = this._assertAuthorized(ctx, [ROLES.ISSUER, ROLES.ADMIN], ['Org1MSP']);

    const existing = await this._readDocumentRecord(ctx, cleanId);
    if (existing) {
      throw new Error(`Duplicate document: '${cleanId}' is already registered.`);
    }

    const timestamp = this._getTxTimestampISO(ctx);
    const txId = ctx.stub.getTxID();

    // Bind issuer metadata to the authenticated Fabric identity rather than trusting raw input alone.
    const record = {
      documentId: cleanId,
      documentHash: cleanHash,
      issuerId: `${caller.mspId}:${cleanIssuerId}`,
      issuerMsp: caller.mspId,
      issuerIdentity: caller.clientId,
      documentType: cleanType,
      timestamp,
      status: STATUS.ACTIVE,
    };

    const key = this._getDocumentKey(ctx, cleanId);
    await ctx.stub.putState(key, Buffer.from(JSON.stringify(record)));

    ctx.stub.setEvent(
      'DocumentRegistered',
      Buffer.from(
        JSON.stringify({
          documentId: cleanId,
          documentHash: cleanHash,
          issuerId: record.issuerId,
          timestamp,
          txId,
        })
      )
    );

    return JSON.stringify({ ...record, txId });
  }

  /**
   * Compares a submitted SHA-256 hash against the ledger-registered fingerprint.
   * Permission: VERIFIER, ISSUER, or ADMIN.
   */
  async verifyDocument(ctx, documentId, submittedHash) {
    const cleanId = this._validateNonEmpty(documentId, 'documentId');
    const cleanSubmittedHash = this._validateHash(submittedHash, 'submittedHash');

    const caller = this._assertAuthorized(
      ctx,
      [ROLES.VERIFIER, ROLES.ISSUER, ROLES.ADMIN],
      ['Org1MSP', 'Org2MSP']
    );

    const record = await this._readDocumentRecord(ctx, cleanId);
    if (!record) {
      throw new Error(`Document not found: '${cleanId}' does not exist on the ledger.`);
    }

    const timestamp = this._getTxTimestampISO(ctx);
    const txId = ctx.stub.getTxID();

    if (record.status === STATUS.REVOKED) {
      const revokedResponse = {
        documentId: cleanId,
        result: 'REVOKED',
        valid: false,
        status: record.status,
        message: 'Document has been revoked and cannot be verified as valid.',
        timestamp,
        txId,
      };
      ctx.stub.setEvent('DocumentVerified', Buffer.from(JSON.stringify(revokedResponse)));
      return JSON.stringify(revokedResponse);
    }

    const isMatch = record.documentHash === cleanSubmittedHash;
    const verificationResult = {
      documentId: cleanId,
      result: isMatch ? 'MATCH' : 'MISMATCH',
      valid: isMatch,
      status: record.status,
      timestamp,
      txId,
      verifierMsp: caller.mspId,
    };

    ctx.stub.setEvent('DocumentVerified', Buffer.from(JSON.stringify(verificationResult)));
    return JSON.stringify(verificationResult);
  }

  /**
   * Retrieves a document record from world state.
   * Handles missing records gracefully.
   */
  async getDocument(ctx, documentId) {
    const cleanId = this._validateNonEmpty(documentId, 'documentId');
    this._assertAuthorized(
      ctx,
      [ROLES.ISSUER, ROLES.VERIFIER, ROLES.ADMIN],
      ['Org1MSP', 'Org2MSP']
    );

    const record = await this._readDocumentRecord(ctx, cleanId);
    if (!record) {
      return JSON.stringify({
        found: false,
        documentId: cleanId,
        message: `Document '${cleanId}' not found.`,
      });
    }

    return JSON.stringify({
      found: true,
      ...record,
    });
  }

  /**
   * Retrieves immutable transaction history for a document key.
   * Handles unavailable history-query support gracefully.
   */
  async getDocumentHistory(ctx, documentId) {
    const cleanId = this._validateNonEmpty(documentId, 'documentId');
    this._assertAuthorized(
      ctx,
      [ROLES.ISSUER, ROLES.VERIFIER, ROLES.ADMIN],
      ['Org1MSP', 'Org2MSP']
    );

    const key = this._getDocumentKey(ctx, cleanId);

    if (typeof ctx.stub.getHistoryForKey !== 'function') {
      return JSON.stringify({
        documentId: cleanId,
        historySupported: false,
        history: [],
        message: 'History queries are not supported in this ledger environment.',
      });
    }

    try {
      const iterator = await ctx.stub.getHistoryForKey(key);
      const history = [];

      while (true) {
        const res = await iterator.next();
        if (res.value) {
          const seconds = Number(res.value.timestamp?.seconds?.low ?? res.value.timestamp?.seconds ?? 0);
          const nanos = Number(res.value.timestamp?.nanos ?? 0);
          const txTimestamp = new Date(seconds * 1000 + Math.floor(nanos / 1e6)).toISOString();

          let parsedValue = null;
          if (res.value.value && res.value.value.length > 0) {
            parsedValue = JSON.parse(res.value.value.toString('utf8'));
          }

          history.push({
            txId: res.value.txId,
            timestamp: txTimestamp,
            isDelete: Boolean(res.value.isDelete),
            record: parsedValue,
          });
        }
        if (res.done) {
          await iterator.close();
          break;
        }
      }

      return JSON.stringify({
        documentId: cleanId,
        historySupported: true,
        history,
      });
    } catch (err) {
      return JSON.stringify({
        documentId: cleanId,
        historySupported: false,
        history: [],
        message: `History query unavailable: ${err.message}`,
      });
    }
  }

  /**
   * Revokes an active document while preserving its original hash and history.
   * Permission: Authorized ADMIN (or Org1MSP Admin identity when role attr is absent).
   */
  async revokeDocument(ctx, documentId, reason) {
    const cleanId = this._validateNonEmpty(documentId, 'documentId');
    const cleanReason = this._validateNonEmpty(reason, 'reason');

    const caller = this._assertAuthorized(ctx, [ROLES.ADMIN], ['Org1MSP']);
    if (!caller.role && !/admin/i.test(caller.clientId)) {
      throw new Error('Unauthorized: Only an authorized administrator can revoke documents.');
    }

    const record = await this._readDocumentRecord(ctx, cleanId);
    if (!record) {
      throw new Error(`Document not found: '${cleanId}' does not exist on the ledger.`);
    }

    if (record.issuerMsp !== caller.mspId) {
      throw new Error(
        `Unauthorized: MSP '${caller.mspId}' cannot revoke a document issued by '${record.issuerMsp}'.`
      );
    }

    if (record.status === STATUS.REVOKED) {
      throw new Error(`Invalid state: Document '${cleanId}' is already REVOKED.`);
    }

    const timestamp = this._getTxTimestampISO(ctx);
    const txId = ctx.stub.getTxID();

    const updatedRecord = {
      ...record,
      status: STATUS.REVOKED,
      revocationReason: cleanReason,
      revokedAt: timestamp,
      revokedBy: caller.clientId,
    };

    const key = this._getDocumentKey(ctx, cleanId);
    await ctx.stub.putState(key, Buffer.from(JSON.stringify(updatedRecord)));

    ctx.stub.setEvent(
      'DocumentRevoked',
      Buffer.from(
        JSON.stringify({
          documentId: cleanId,
          reason: cleanReason,
          timestamp,
          txId,
        })
      )
    );

    return JSON.stringify({ ...updatedRecord, txId });
  }
}

module.exports = DocuChainContract;
