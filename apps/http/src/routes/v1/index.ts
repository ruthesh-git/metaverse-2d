import { Router } from "express";
import { adminRouter } from "./adminRoutes.js";
import { userRouter } from "./userRoute.js";
import { spaceRouter } from "./spaceRoutes.js";
import {
  signInSchema,
  signUpSchema,
} from "../../types/schema.js";
import { prisma } from "@repo/db/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken"
import { JWT_PASSWORD } from "../../config.js";
const SALT_ROUNDS = 10;
export const router = Router();

// TODO(SECURITY): admins must be created via /admin route only
router.post("/signup", async (req, res) => {

    try {
        const parsedData = signUpSchema.safeParse(req.body);
        if (!parsedData.success) {
            res.status(400).json({ "message": "validation error" })
            return
        }
        const existingUser = await prisma.user.findUnique({
            where: {
                username: parsedData.data.username
            }
        });

        if (existingUser) {
            return res.status(400).json({ "message": "Username already Exists" })
        }

        const hashedPassword = await bcrypt.hash(parsedData.data.password, SALT_ROUNDS);

        const user = await prisma.user.create({
            data: {
                username: parsedData.data.username,
                password: hashedPassword,
                role: parsedData.data.type === "admin" ? "Admin" : "User",
            },
            select: {
                id: true,
                username: true,
                role: true,
                avatarId: true,
            }
        });

        res.status(201).json({ "message": "User created successfully", "userId": user.id });
    }
    catch (error) {
        // TODO : should take care of the race condition
        // if (
        //     error instanceof prisma.PrismaClientKnownRequestError &&
        //     error.code === "P2002"
        // ) {
        //     return res.status(400).json({ message: "Username already exists" });
        // }
        console.error("Signup error:", error);
        res.status(500).json({ error: "Internal server error" });
    }

})

router.post("/signin", async (req, res) => {
    try {
        const parsedData = signInSchema.safeParse(req.body);
        if (!parsedData.success) {
            res.status(400).json({ "message": "validation error" })
            return
        }
        const user = await prisma.user.findUnique({
            where: {
                username: parsedData.data.username
            }
        });

        if (user == null) return res.status(403).json({ "message": "user doesn't exist" });

        const isValid = await bcrypt.compare(parsedData.data.password, user.password);

        if (!isValid) {
            res.status(403).json({ "message": "Invalid Credentials" })
            return;
        }

        const token = jwt.sign({
            userId: user.id,
            role: user.role
        }, JWT_PASSWORD);

        return res.status(200).json({ token });

    } catch (error) {

    }
})

// get all elements
router.get("/elements", async (req, res) => {
    const elements = await prisma.element.findMany()
    res.json({elements : elements.map(e => ({
        id: e.id,
        imageUrl: e.imageUrl,
        width: e.width,
        height: e.height,
        static: e.static,
    }))});
})

//get all available avatars
router.get("/avatars", async (req, res) => {
    try {
        const avatars = await prisma.avatar.findMany({  // Add await here
            select: {
                id: true,
                name: true,
                imageUrl: true,
            }
        })
        res.json({ avatars });
    } catch (error) {
        console.error("Get avatars error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
})

router.use("/admin", adminRouter)
router.use("/user", userRouter)
router.use("/space", spaceRouter)