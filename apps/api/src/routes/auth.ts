import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";

import { env } from "../config";
import { pool } from "../db/pool";
import { requireAuth } from "../middleware/auth";

const router = Router();

const authSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  email: z.string().email(),
  password: z.string().min(8).max(72)
});

function createToken(user: { id: string; email: string }) {
  return jwt.sign({ sub: user.id, email: user.email }, env.JWT_SECRET, { expiresIn: "7d" });
}

router.post("/register", async (request, response, next) => {
  try {
    const data = authSchema.extend({ name: z.string().min(2).max(120) }).parse(request.body);
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [data.email.toLowerCase()]);

    if (existing.rowCount) {
      return response.status(409).json({ message: "An account with that email already exists." });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const result = await pool.query(
      `
        INSERT INTO users (name, email, password_hash)
        VALUES ($1, $2, $3)
        RETURNING id, name, email, created_at
      `,
      [data.name, data.email.toLowerCase(), passwordHash]
    );

    const user = result.rows[0];
    return response.status(201).json({
      token: createToken(user),
      user
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", async (request, response, next) => {
  try {
    const data = authSchema.pick({ email: true, password: true }).parse(request.body);
    const result = await pool.query(
      `
        SELECT id, name, email, password_hash, created_at
        FROM users
        WHERE email = $1
      `,
      [data.email.toLowerCase()]
    );

    const user = result.rows[0];
    if (!user) {
      return response.status(401).json({ message: "Invalid email or password." });
    }

    const matches = await bcrypt.compare(data.password, user.password_hash);
    if (!matches) {
      return response.status(401).json({ message: "Invalid email or password." });
    }

    return response.json({
      token: createToken(user),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        created_at: user.created_at
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireAuth, async (request, response, next) => {
  try {
    const result = await pool.query(
      "SELECT id, name, email, created_at FROM users WHERE id = $1",
      [request.user?.id]
    );

    return response.json({ user: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

export default router;