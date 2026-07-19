const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const port = 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Database connection
const db = new sqlite3.Database('./tasks.db');

// Create tasks table
db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        priority TEXT NOT NULL,
        due_date TEXT NOT NULL,
        status TEXT DEFAULT 'Pending'
    )
`);


// API ROUTES

// GET all tasks
app.get('/tasks', (req, res) => {
    db.all('SELECT * FROM tasks ORDER BY due_date ASC', (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// POST - Add new task
app.post('/tasks', (req, res) => {
    const { title, description, priority, due_date } = req.body;

    // Validation
    if (!title || !priority || !due_date) {
        res.status(400).json({ error: 'Title, priority, and due date are required.' });
        return;
    }

    const sql = `INSERT INTO tasks (title, description, priority, due_date) VALUES (?, ?, ?, ?)`;
    db.run(sql, [title, description, priority, due_date], function (err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'Task added!', taskId: this.lastID });
    });
});

// PUT - Update task
app.put('/tasks/:id', (req, res) => {
    const { title, description, priority, due_date, status } = req.body;
    const { id } = req.params;

    if (!title || !priority || !due_date || !status) {
        res.status(400).json({ error: 'All fields are required for update.' });
        return;
    }

    const sql = `UPDATE tasks SET title = ?, description = ?, priority = ?, due_date = ?, status = ? WHERE id = ?`;
    db.run(sql, [title, description, priority, due_date, status, id], function (err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (this.changes === 0) {
            res.status(404).json({ error: 'Task not found' });
            return;
        }
        res.json({ message: 'Task updated!' });
    });
});

// DELETE - Delete task
app.delete('/tasks/:id', (req, res) => {
    const { id } = req.params;
    const sql = `DELETE FROM tasks WHERE id = ?`;
    db.run(sql, id, function (err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (this.changes === 0) {
            res.status(404).json({ error: 'Task not found' });
            return;
        }
        res.json({ message: 'Task deleted!' });
    });
});

// PATCH - Update status only
app.patch('/tasks/:id/status', (req, res) => {
    const { status } = req.body;
    const { id } = req.params;

    if (!status) {
        res.status(400).json({ error: 'Status is required.' });
        return;
    }

    const sql = `UPDATE tasks SET status = ? WHERE id = ?`;
    db.run(sql, [status, id], function (err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (this.changes === 0) {
            res.status(404).json({ error: 'Task not found' });
            return;
        }
        res.json({ message: 'Status updated!' });
    });
});

// Start server
app.listen(port, () => {
    console.log(`🚀 Server running on http://localhost:${port}`);
    console.log(`📊 Database: tasks.db`);
});