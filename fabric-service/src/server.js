const express = require('express');
const cors = require('cors');
const { fabricConfig } = require('./config/fabricConfig');
const { checkLiveConnectivity } = require('./services/gatewayService');
const {
  registerDocument,
  verifyDocument,
  getDocument,
  getDocumentHistory,
  revokeDocument,
} = require('./controllers/documentController');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', async (_req, res) => {
  const fabricStatus = await checkLiveConnectivity();
  res.status(200).json({
    status: 'ok',
    service: 'docuchain-fabric-service',
    fabric: fabricStatus,
  });
});

app.post('/api/fabric/documents', registerDocument);
app.post('/api/fabric/verify', verifyDocument);
app.get('/api/fabric/documents/:documentId', getDocument);
app.get('/api/fabric/documents/:documentId/history', getDocumentHistory);
app.post('/api/fabric/documents/:documentId/revoke', revokeDocument);

if (require.main === module) {
  app.listen(fabricConfig.port, () => {
    console.log(`[fabric-service] Listening on port ${fabricConfig.port}`);
  });
}

module.exports = { app };
