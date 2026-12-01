import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import * as Y from 'yjs';

const execFileAsync = promisify(execFile);
const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

const PORT = process.env.PORT || 4000;
const SOFFICE_BIN = process.env.SOFFICE_BIN || 'soffice';

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'warm-paper-collab-and-converter' });
});

// Genuine Sandboxed Document Conversion Endpoint (LibreOffice Headless)
app.post('/api/convert', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const targetFormat = String(req.body.targetFormat || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '');
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'wp-conv-'));
  try {
    const inputPath = path.join(tmpDir, path.basename(req.file.originalname));
    await fs.writeFile(inputPath, req.file.buffer);
    await execFileAsync(
      SOFFICE_BIN,
      ['--headless', '--norestore', '--nolockcheck', '--convert-to', targetFormat, '--outdir', tmpDir, inputPath],
      { timeout: 60000 }
    );
    const outFiles = await fs.readdir(tmpDir);
    const converted = outFiles.find((f) => f.toLowerCase().endsWith(`.${targetFormat}`) && f !== path.basename(inputPath));
    if (!converted) {
      return res.status(500).json({ error: 'Conversion produced no output file.' });
    }
    const outBytes = await fs.readFile(path.join(tmpDir, converted));
    res.setHeader('Content-Disposition', `attachment; filename="${converted}"`);
    res.send(outBytes);
  } catch (err) {
    res.status(501).json({
      error: 'LibreOffice headless worker unavailable or failed.',
      detail: err instanceof Error ? err.message : String(err),
    });
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
});

// Real-Time Yjs CRDT WebSocket Room Sync Server
const server = createServer(app);
const wss = new WebSocketServer({ server });
const rooms = new Map();

function getRoom(roomName) {
  if (!rooms.has(roomName)) {
    rooms.set(roomName, { doc: new Y.Doc(), clients: new Set() });
  }
  return rooms.get(roomName);
}

wss.on('connection', (ws, req) => {
  const roomName = (req.url || '/default').replace(/^\//, '') || 'default';
  const room = getRoom(roomName);
  room.clients.add(ws);

  // Send initial full CRDT state
  const initUpdate = Y.encodeStateAsUpdate(room.doc);
  ws.send(initUpdate);

  ws.on('message', (data) => {
    const update = new Uint8Array(data);
    Y.applyUpdate(room.doc, update);
    for (const client of room.clients) {
      if (client !== ws && client.readyState === 1) {
        client.send(update);
      }
    }
  });

  ws.on('close', () => {
    room.clients.delete(ws);
  });
});

server.listen(PORT, () => {
  console.log(`Warm Paper Collaboration & Conversion Server listening on http://127.0.0.1:${PORT}`);
});
