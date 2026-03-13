import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

import { env } from "../config";

type TokenPayload = {
  sub: string;
  email: string;
};

export function requireAuth(request: Request, response: Response, next: NextFunction) {
  const header = request.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    return response.status(401).json({ message: "Authentication required." });
  }

  try {
    const token = header.replace("Bearer ", "");
    const payload = jwt.verify(token, env.JWT_SECRET) as TokenPayload;
    request.user = { id: payload.sub, email: payload.email };
    return next();
  } catch {
    return response.status(401).json({ message: "Invalid authentication token." });
  }
}