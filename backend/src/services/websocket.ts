import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import db from '../models/database';

interface AuthenticatedSocket extends WebSocket {
  userId?: string;
  rooms?: Set<string>;
}

export function setupWebSocket(server: HttpServer) {
  const wss = new WebSocketServer({ server, path: '/ws' });
  const clients = new Map<string, Set<AuthenticatedSocket>>();

  wss.on('connection', (ws: AuthenticatedSocket, req) => {
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    const token = url.searchParams.get('token');

    if (!token) {
      ws.close(4001, 'No token');
      return;
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as { userId: string };
      ws.userId = decoded.userId;
      ws.rooms = new Set();
    } catch {
      ws.close(4001, 'Invalid token');
      return;
    }

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        handleMessage(ws, msg, clients);
      } catch (e) {
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    });

    ws.on('close', () => {
      if (ws.rooms) {
        ws.rooms.forEach(roomId => {
          const roomClients = clients.get(roomId);
          if (roomClients) {
            roomClients.delete(ws);
            if (roomClients.size === 0) clients.delete(roomId);
          }
        });
      }
    });

    ws.send(JSON.stringify({ type: 'connected', userId: ws.userId }));
  });
}

function handleMessage(ws: AuthenticatedSocket, msg: any, clients: Map<string, Set<AuthenticatedSocket>>) {
  switch (msg.type) {
    case 'join_room': {
      const { roomId } = msg;
      if (!roomId) return;
      const member = db.prepare('SELECT * FROM room_members WHERE room_id = ? AND user_id = ?').get(roomId, ws.userId!);
      if (!member) {
        ws.send(JSON.stringify({ type: 'error', message: 'Not a member of this room' }));
        return;
      }
      ws.rooms!.add(roomId);
      if (!clients.has(roomId)) clients.set(roomId, new Set());
      clients.get(roomId)!.add(ws);
      ws.send(JSON.stringify({ type: 'joined_room', roomId }));
      break;
    }
    case 'leave_room': {
      const { roomId } = msg;
      ws.rooms!.delete(roomId);
      clients.get(roomId)?.delete(ws);
      break;
    }
    case 'send_message': {
      const { roomId, content } = msg;
      if (!roomId || !content || typeof content !== 'string' || content.trim().length === 0) return;
      if (!ws.rooms!.has(roomId)) return;

      const id = uuidv4();
      const user = db.prepare('SELECT username FROM users WHERE id = ?').get(ws.userId!) as any;
      db.prepare('INSERT INTO messages (id, room_id, user_id, content) VALUES (?, ?, ?, ?)').run(id, roomId, ws.userId!, content.trim());

      const outMsg = JSON.stringify({
        type: 'new_message',
        message: { id, room_id: roomId, user_id: ws.userId, username: user.username, content: content.trim(), created_at: new Date().toISOString() }
      });

      clients.get(roomId)?.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(outMsg);
        }
      });
      break;
    }
    case 'typing': {
      const { roomId } = msg;
      if (!roomId || !ws.rooms!.has(roomId)) return;
      const user = db.prepare('SELECT username FROM users WHERE id = ?').get(ws.userId!) as any;
      const outMsg = JSON.stringify({ type: 'typing', roomId, userId: ws.userId, username: user.username });
      clients.get(roomId)?.forEach(client => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(outMsg);
        }
      });
      break;
    }
  }
}