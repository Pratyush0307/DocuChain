const express = require('express');
const cors = require('cors');
const { fabricConfig } = require('./config/fabricConfig');
const { getGatewayStatus } = require('./services/gatewayService');
const {
  registerDocumentPlaceholder,
  verifyDocumentPlaceholder,
  getDocumentPlaceholder,
} = require('./controllers/documentController');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  const fabricStatus = getGatewayStatus();
  res.status(200).json({
    status: 'ok',
    service: 'docuchain-fabric-service',
    fabric: fabricStatus,
  });
});

app.post('/api/fabric/documents', registerDocumentPlaceholder);
app.post('/api/fabric/verify', verifyDocumentPlaceholder);
app.get('/api/fabric/documents/:documentId', getDocumentPlaceholder);

const server = app.listen(fabricConfig.port, () => {
  const status = getGatewayStatus();
  console.log(
    `[fabric-service] Listening on port ${fabricConfig.port} | Fabric configured: ${status.configured}`
  );
});

module.exports = { app, server };
