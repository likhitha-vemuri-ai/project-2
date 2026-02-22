import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || "health-guard-secret-key-2024";
const db = new Database("health_guard.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT, -- 'citizen', 'asha', 'government'
    district TEXT,
    village TEXT
  );

  CREATE TABLE IF NOT EXISTS health_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    name TEXT,
    age INTEGER,
    gender TEXT,
    house_no TEXT,
    street TEXT,
    ward_no TEXT,
    village TEXT,
    district TEXT,
    state TEXT,
    problem TEXT,
    facilities_needed TEXT,
    symptoms TEXT,
    latitude REAL,
    longitude REAL,
    status TEXT DEFAULT 'Normal', -- 'Normal', 'Emergency'
    process_status TEXT DEFAULT 'Pending', -- 'Pending', 'In Progress', 'Resolved'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Auth Middleware
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  };

  // --- Auth Routes ---
  app.post("/api/auth/signup", async (req, res) => {
    const { username, email, password, role, district, village } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const stmt = db.prepare("INSERT INTO users (username, email, password, role, district, village) VALUES (?, ?, ?, ?, ?, ?)");
      const info = stmt.run(username, email, hashedPassword, role, district || null, village || null);
      res.status(201).json({ id: info.lastInsertRowid });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const user: any = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user) return res.status(400).json({ error: "User not found" });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: "Invalid password" });

    const token = jwt.sign({ id: user.id, username: user.username, role: user.role, district: user.district, village: user.village }, JWT_SECRET);
    res.json({ token, user: { id: user.id, username: user.username, role: user.role, district: user.district, village: user.village } });
  });

  // --- Health Record Routes ---
  app.post("/api/health/submit", authenticateToken, (req: any, res) => {
    const { name, age, gender, house_no, street, ward_no, village, district, state, problem, facilities_needed, symptoms, latitude, longitude, status } = req.body;
    try {
      const stmt = db.prepare(`
        INSERT INTO health_records 
        (user_id, name, age, gender, house_no, street, ward_no, village, district, state, problem, facilities_needed, symptoms, latitude, longitude, status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(req.user.id, name, age, gender, house_no, street, ward_no, village, district, state, problem, facilities_needed, symptoms, latitude, longitude, status);
      res.status(201).json({ message: "Record submitted successfully" });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/health/records", authenticateToken, (req: any, res) => {
    let records;
    if (req.user.role === 'government') {
      records = db.prepare("SELECT * FROM health_records ORDER BY created_at DESC").all();
    } else if (req.user.role === 'asha') {
      // ASHA workers see records in their district/village
      records = db.prepare("SELECT * FROM health_records WHERE district = ? ORDER BY created_at DESC").all(req.user.district);
    } else {
      records = db.prepare("SELECT * FROM health_records WHERE user_id = ? ORDER BY created_at DESC").all(req.user.id);
    }
    res.json(records);
  });

  app.patch("/api/health/status/:id", authenticateToken, (req: any, res) => {
    const { process_status } = req.body;
    if (req.user.role !== 'asha' && req.user.role !== 'government') {
      return res.status(403).json({ error: "Unauthorized" });
    }
    try {
      const stmt = db.prepare("UPDATE health_records SET process_status = ? WHERE id = ?");
      stmt.run(process_status, req.params.id);
      res.json({ message: "Status updated" });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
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

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
