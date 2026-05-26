import { Router } from 'express';
import db from '../db/init';

export const apiRouter = Router();

apiRouter.get('/', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM todos').all();
    res.status(200).json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

apiRouter.post('/', (req, res) => {
  try {
    const { title } = req.body;
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'Title is required' });
    }
    const stmt = db.prepare('INSERT INTO todos (title, completed) VALUES (?, 0)');
    const result = stmt.run(title);
    const newRow = db.prepare('SELECT * FROM todos WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newRow);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

apiRouter.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { completed } = req.body;
    if (completed === undefined || typeof completed !== 'boolean') {
      return res.status(400).json({ error: 'Completed (boolean) is required' });
    }
    const existing = db.prepare('SELECT * FROM todos WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Todo not found' });
    }
    db.prepare('UPDATE todos SET completed = ? WHERE id = ?').run(completed ? 1 : 0, id);
    const updated = db.prepare('SELECT * FROM todos WHERE id = ?').get(id);
    res.status(200).json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

apiRouter.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.prepare('SELECT * FROM todos WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Todo not found' });
    }
    db.prepare('DELETE FROM todos WHERE id = ?').run(id);
    res.status(200).json({ message: 'Todo deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});