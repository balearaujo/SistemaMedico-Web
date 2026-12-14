import type { NextFunction, Request, Response } from "express";
import { pool } from "../conf/db.ts"; // ajusta la ruta/nombre de tu conexión en src/conf

export const requireRole = (...allowedRoles: Array<"doctor" | "secretaria">) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      const idUser = (req as any).user?.id_user;
      if (!idUser) {
        return res.status(401).json({ message: "Usuario no autenticado" });
      }

      const [rows]: any = await pool.query(
        "SELECT role FROM users WHERE id_user = ? LIMIT 1",
        [idUser]
      );

      if (!rows || rows.length === 0) {
        return res.status(401).json({ message: "Usuario no encontrado" });
      }

      const userRole = rows[0].role;
      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({
          message: "Acceso denegado: no cuentas con permisos para esta acción",
        });
      }

      return next();
    } catch (error) {
      console.error("Role middleware error:", error);
      return res.status(500).json({ message: "Error al validar permisos de usuario" });
    }
  };
};