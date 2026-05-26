import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import db from '../models/database';
import { authenticate, AuthRequest } from '../middleware/auth';

export const chatRoutes = Router();
chatRoutes.use(authenticate);

const createRoomSchema = z.object({ name: z.string().min(1).max(100) });

chatRoutes.post('/rooms', (req: AuthRequest, res: Response) => {
  const parsed = createRoomSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.errors });

  const id = uuidv4();
  db.prepare('INSERT INTO rooms (id, name, created_by) VALUES (?, ?, ?)').run(id, parsed.data.name, req.userId!);
  db.prepare('INSERT INTO room_members (room_id, user_id) VALUES (?, ?)').run(id, req.userId!);
  res.status(201).json({ id, name: parsed.data.name });
});

chatRoutes.get('/rooms', (req: AuthRequest, res: Response) => {
  const rooms = db.prepare(`
    SELECT r.* FROM rooms r
    JOIN room_members rm ON r.id = rm.room_id
    WHERE rm.user_id = ?
  `).all(req.userId!);
  res.json({ rooms });
});

chatRoutes.post('/rooms/:roomId/join', (req: AuthRequest, res: Response) => {
  const { roomId } = req.params;
  const room = db.prepare('SELECT id FROM rooms WHERE id = ?').get(roomId);
  if (!room) return res.status(404).json({ error: 'Room not found' });

  const existing = db.prepare('SELECT * FROM room_members WHERE room_id = ? AND user_id = ?').get(roomId, req.userId!);
  if (!existing) {
    db.prepare('INSERT INTO room_members (room_id, user_id) VALUES (?, ?)').run(roomId, req.userId!);
  }
  res.json({ message: 'Joined room' });
});

chatRoutes.get('/rooms/:roomId/messages', (req: AuthRequest, res: Response) => {
  const { roomId } = req.params;
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
  const offset = parseInt(req.query.offset as string) || 0;

  const messages = db.prepare(`
    SELECT m.*, u.username FROM messages m
    JOIN users u ON m.user_id = u.id
    WHERE m.room_id = ?
    ORDER BY m.created_at DESC
    LIMIT ? OFFSET ?
  `).all(roomId, limit, offset);
  res.json({ messages: messages.reverse() });
});