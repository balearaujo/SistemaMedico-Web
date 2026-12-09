///middleware 

import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export interface AuthPayload {
  id_user: number;
  iat?: number;
  exp?: number;
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction): any => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(500).json({ message: "Token no proporcionado o formato inválido" });
    }

    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return res.status(500).json({ message: "Token vacío" });
    }

    const secret = process.env.JWT_SECRET || "¿";
    const decoded = jwt.verify(token, secret) as AuthPayload;

    (req as any).user = decoded;
    return next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    return res.status(500).json({ message: "Error al verificar o decodificar el token" });
  }
};

export default authMiddleware;