// src/index.ts
import express, { Request, Response, NextFunction } from 'express';
import { Pool } from 'pg';
import bcrypt from 'bcrypt';
import cors from "cors";

// ──────────────────────────────────────────────
//  DB
// ──────────────────────────────────────────────
const pool = new Pool({
  user: 'admin',
  host: 'localhost',
  database: 'iot_system',
  password: 'senha_super_segura',
  port: 5432,
});

// ──────────────────────────────────────────────
//  Types
// ──────────────────────────────────────────────
interface CreateUserBody {
  reg: string;
  username: string;
  password: string;
}

interface User {
  id: number;
  reg: string;
  username: string;
  created_at: Date;
}

// ──────────────────────────────────────────────
//  App
// ──────────────────────────────────────────────
const app = express();
app.use(cors());
app.use(express.json());

// ──────────────────────────────────────────────
//  Routes
// ──────────────────────────────────────────────

// POST /users - cria usuário
app.post('/users', async (req: Request<{}, {}, CreateUserBody>, res: Response) => {
  const { reg, username, password } = req.body;

  if (!reg || !username || !password) {
    res.status(400).json({ error: 'registro, nome e senha são obrigatórios.' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const result = await pool.query<{ id: number, username: string, reg: string, created_at: string }>(
    'INSERT INTO users (reg, username, password_hash) VALUES ($1, $2, $3) RETURNING id, username, reg, created_at',
    [reg, username, passwordHash]
  );

  res.status(201).json({ message: 'Usuario criado com sucesso.', user: {id: result.rows[0].id, username: result.rows[0].username, reg: result.rows[0].reg, created_at: result.rows[0].created_at }});
});

// GET /users - lista todos os usuários
app.get('/users', async (_req: Request, res: Response) => {
  const result = await pool.query<User>(
    'SELECT id, reg, username, created_at FROM users ORDER BY id'
  );

  res.json(result.rows);
});

// GET /users/:id - busca usuário por ID
app.get('/users/:id', async (req: Request<{ id: string }>, res: Response) => {
  const id = Number(req.params.id);

  if (isNaN(id)) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }

  const result = await pool.query<User>(
    'SELECT id, reg, username, created_at FROM users WHERE id = $1',
    [id]
  );

  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Usuário não encontrado.' });
    return;
  }

  res.json(result.rows[0]);
});

// POST /login - autentica usuário
app.post('/login', async (req: Request<{}, {}, { reg: string; username: string; password: string }>, res: Response) => {
  const { reg, username, password } = req.body;

  if (!reg || !username || !password) {
    res.status(400).json({ error: 'registro, nome e senha são obrigatórios.' });
    return;
  }

  const result = await pool.query<User & { password_hash: string }>(
    'SELECT id, reg, username, password_hash FROM users WHERE username = $1',
    [username]
  );

  if (result.rows.length === 0) {
    res.status(401).json({ error: 'Credenciais inválidas.' });
    return;
  }

  const user = result.rows[0];
  const senhaCorreta = await bcrypt.compare(password, user.password_hash);

  if (!senhaCorreta) {
    res.status(401).json({ error: 'Credenciais inválidas.' });
    return;
  }

  const { password_hash, ...userSemSenha } = user;
  res.json({ message: 'Login realizado com sucesso.', success: true, user: userSemSenha });
});

// ──────────────────────────────────────────────
//  Error handler global
// ──────────────────────────────────────────────
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

// ──────────────────────────────────────────────
//  Start
// ──────────────────────────────────────────────
const PORT = process.env.PORT ?? 3000;
app.listen(PORT, () => console.log(`API rodando em http://localhost:${PORT}`));