import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import pg from "pg";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import http from 'http';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Pool } = pg;

// Use the transaction pooler URL from environment variables
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

async function initDb() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        username TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'admin')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS bills (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        full_text TEXT NOT NULL,
        ai_summary TEXT,
        key_points TEXT,
        impact TEXT,
        category TEXT NOT NULL,
        author TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS bill_sections (
        id SERIAL PRIMARY KEY,
        bill_id INTEGER NOT NULL REFERENCES bills(id),
        section_number TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS votes (
        id SERIAL PRIMARY KEY,
        bill_id INTEGER NOT NULL REFERENCES bills(id),
        section_id INTEGER REFERENCES bill_sections(id),
        user_id INTEGER NOT NULL REFERENCES users(id),
        vote_type VARCHAR(10) CHECK(vote_type IN ('support', 'oppose')),
        UNIQUE(bill_id, section_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS comments (
        id SERIAL PRIMARY KEY,
        bill_id INTEGER NOT NULL REFERENCES bills(id),
        section_id INTEGER REFERENCES bill_sections(id),
        parent_id INTEGER REFERENCES comments(id),
        user_id INTEGER NOT NULL REFERENCES users(id),
        username TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Migration for existing tables if they use TEXT for user_id
      DO $$ 
      BEGIN 
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'votes' AND column_name = 'user_id' AND data_type = 'text') THEN
          ALTER TABLE votes ALTER COLUMN user_id TYPE INTEGER USING user_id::integer;
          ALTER TABLE votes ADD CONSTRAINT fk_votes_user FOREIGN KEY (user_id) REFERENCES users(id);
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'comments' AND column_name = 'user_id' AND data_type = 'text') THEN
          ALTER TABLE comments ALTER COLUMN user_id TYPE INTEGER USING user_id::integer;
          ALTER TABLE comments ADD CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users(id);
        END IF;
      END $$;
    `);
  } catch (err) {
    console.error("Database initialization error:", err);
  } finally {
    client.release();
  }
}

async function startServer() {
  await initDb();
  
  const app = express();
  const PORT = 3000;

  // Create HTTP server
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  const broadcast = (data: any) => {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(data));
      }
    });
  };

  wss.on('connection', (ws) => {
    console.log('New WebSocket connection');
  });

  app.use(express.json());

  const JWT_SECRET = process.env.JWT_SECRET || 'legislative-transparency-secret';

  // Auth Routes
  app.post("/api/auth/signup", async (req, res) => {
    const { email, password, username } = req.body;
    try {
      const password_hash = await bcrypt.hash(password, 10);
      const result = await pool.query(
        "INSERT INTO users (email, password_hash, username, role) VALUES ($1, $2, $3, $4) RETURNING id, email, username, role",
        [email, password_hash, username, 'citizen']
      );
      const user = result.rows[0];
      const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ user, token });
    } catch (err: any) {
      if (err.code === '23505') {
        return res.status(400).json({ error: "Email already exists" });
      }
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    try {
      const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
      const user = result.rows[0];
      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(401).json({ error: "Invalid email or password" });
      }
      const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });
      const { password_hash, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword, token });
    } catch (err) {
      res.status(500).json({ error: "Failed to login" });
    }
  });

  app.get("/api/auth/me", async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: "No token" });
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { id: number };
      const result = await pool.query("SELECT id, email, username, role FROM users WHERE id = $1", [decoded.id]);
      const user = result.rows[0];
      if (!user) return res.status(404).json({ error: "User not found" });
      res.json(user);
    } catch (err) {
      res.status(401).json({ error: "Invalid token" });
    }
  });

  // API Routes
  app.get("/api/bills", async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT b.*, 
               (SELECT COUNT(*) FROM votes WHERE bill_id = b.id AND section_id IS NULL AND vote_type = 'support') as support_count,
               (SELECT COUNT(*) FROM votes WHERE bill_id = b.id AND section_id IS NULL AND vote_type = 'oppose') as oppose_count,
               (SELECT COUNT(*) FROM comments WHERE bill_id = b.id) as comment_count
        FROM bills b
        ORDER BY created_at DESC
      `);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch bills" });
    }
  });

  app.get("/api/bills/:id", async (req, res) => {
    try {
      const billResult = await pool.query(`
        SELECT b.*, 
               (SELECT COUNT(*) FROM votes WHERE bill_id = b.id AND section_id IS NULL AND vote_type = 'support') as support_count,
               (SELECT COUNT(*) FROM votes WHERE bill_id = b.id AND section_id IS NULL AND vote_type = 'oppose') as oppose_count
        FROM bills b WHERE b.id = $1
      `, [req.params.id]);
      
      const bill = billResult.rows[0];
      if (!bill) return res.status(404).json({ error: "Bill not found" });
      
      const sectionsResult = await pool.query(`
        SELECT s.*,
               (SELECT COUNT(*) FROM votes WHERE section_id = s.id AND vote_type = 'support') as support_count,
               (SELECT COUNT(*) FROM votes WHERE section_id = s.id AND vote_type = 'oppose') as oppose_count
        FROM bill_sections s WHERE s.bill_id = $1
      `, [req.params.id]);

      const commentsResult = await pool.query("SELECT * FROM comments WHERE bill_id = $1 ORDER BY created_at DESC", [req.params.id]);
      res.json({ ...bill, sections: sectionsResult.rows, comments: commentsResult.rows });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch bill details" });
    }
  });

  app.post("/api/bills/:id/vote", async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    const { voteType, sectionId } = req.body;
    const billId = req.params.id;

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { id: number };
      const userId = decoded.id;

      let existing;
      if (sectionId) {
        existing = await pool.query("SELECT id FROM votes WHERE bill_id = $1 AND section_id = $2 AND user_id = $3", [billId, sectionId, userId]);
      } else {
        existing = await pool.query("SELECT id FROM votes WHERE bill_id = $1 AND section_id IS NULL AND user_id = $2", [billId, userId]);
      }

      if (existing.rows.length > 0) {
        await pool.query("UPDATE votes SET vote_type = $1 WHERE id = $2", [voteType, existing.rows[0].id]);
      } else {
        await pool.query("INSERT INTO votes (bill_id, section_id, user_id, vote_type) VALUES ($1, $2, $3, $4)", [billId, sectionId || null, userId, voteType]);
      }
      
      broadcast({ type: 'VOTE_UPDATE', billId, sectionId });
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to cast vote" });
    }
  });

  app.post("/api/bills/:id/comment", async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    const { content, sectionId, parentId } = req.body;
    const billId = req.params.id;

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { id: number };
      const userResult = await pool.query("SELECT username FROM users WHERE id = $1", [decoded.id]);
      const user = userResult.rows[0];
      if (!user) return res.status(404).json({ error: "User not found" });

      await pool.query("INSERT INTO comments (bill_id, section_id, parent_id, user_id, username, content) VALUES ($1, $2, $3, $4, $5, $6)", [billId, sectionId || null, parentId || null, decoded.id, user.username, content]);
      broadcast({ type: 'COMMENT_ADDED', billId, sectionId, parentId });
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to post comment" });
    }
  });

  app.post("/api/bills", async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    const { 
      title, 
      summary, 
      full_text, 
      category, 
      ai_summary,
      key_points,
      impact,
      sections 
    } = req.body;
    
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { id: number };
      const userResult = await pool.query("SELECT username, role FROM users WHERE id = $1", [decoded.id]);
      const user = userResult.rows[0];

      if (!user || user.role !== 'admin') {
        return res.status(403).json({ error: "Only administrators can propose laws." });
      }

      const author = user.username;
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        
        const billResult = await client.query(
          "INSERT INTO bills (title, summary, full_text, category, author, ai_summary, key_points, impact) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id", 
          [title, summary, full_text, category, author, ai_summary || null, key_points || null, impact || null]
        );
        
        const billId = billResult.rows[0].id;

        if (sections && Array.isArray(sections)) {
          for (const section of sections) {
            await client.query(
              "INSERT INTO bill_sections (bill_id, section_number, title, content) VALUES ($1, $2, $3, $4)",
              [billId, section.section_number, section.title, section.content]
            );
          }
        }

        await client.query('COMMIT');
        broadcast({ type: 'BILL_PROPOSED', billId });
        res.json({ id: billId });
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error("Error proposing bill:", err);
      res.status(500).json({ error: "Failed to propose bill" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
