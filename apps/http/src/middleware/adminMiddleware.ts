import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { JWT_PASSWORD } from "../config.js";
export const adminMiddleware = (req : Request, res : Response, next : NextFunction) => {
    const header = req.headers["authorization"];
    const token = header?.split(" ")[1];

    if (!token) {
        return res.status(401).json({ "message": "Unauthorized" });
    }

    try {
        const decoded = jwt.verify(token, JWT_PASSWORD) as {role : string , userId : string}
        req.userId = decoded.userId;
        req.role = decoded.role === "Admin" ? "Admin" : "User";
        if (decoded.role !== "Admin") {
            return res.status(401).json({ "message": "Unauthorized" });
        }
        next();
    } catch (error) {
        console.log(error)
        res.status(401).json({"message" : "Unauthorized"})
    }
}