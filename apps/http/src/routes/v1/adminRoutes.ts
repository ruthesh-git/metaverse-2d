import { prisma } from "@repo/db/prisma";
import { Router } from "express";
import { adminMiddleware } from "../../middleware/adminMiddleware.js";
import { createAvatarSchema, createElementSchema, createMapSchema, updateElementSchema } from "../../types/schema.js";

export const adminRouter = Router();

//create element
adminRouter.post("/element", adminMiddleware, async (req, res) => {
    try {
        const parsedData = createElementSchema.safeParse(req.body);
        if (!parsedData.success) {
            return res.status(400).json({ error: parsedData.error.issues })
        }

        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated" });
        }
        const element = await prisma.element.create({
            data: {
                imageUrl: parsedData.data.imageUrl,
                height: parsedData.data.height,
                width: parsedData.data.width,
                static: parsedData.data.static,
            }
        })

        res.status(201).json({ elementId: element.id })
    }
    catch (error) {
        console.error("Create element error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
})

// Update element
adminRouter.put("/element/:elementId", adminMiddleware, async (req, res) => {
    try {
        const parsedData = updateElementSchema.safeParse(req.body);
        if (!parsedData.success) {
            return res.status(400).json({
                message: "Validation Error",
                errors: parsedData.error.issues
            });
        }

        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated" });
        }

        const existingElement = await prisma.element.findUnique({
            where: {
                id: req.params.elementId as string,
            },
        });

        if (!existingElement) {
            return res.status(404).json({ message: "Element not found" });
        }

        const element = await prisma.element.update({
            where: {
                id: req.params.elementId as string,
            },
            data: {
                imageUrl: parsedData.data.imageUrl,
            },
        });

        res.json({
            message: "Element updated successfully",
            elementId: element.id
        });
    } catch (error) {
        console.error("Update element error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

//create avatar
adminRouter.post("/avatar", adminMiddleware, async (req, res) => {
    try {
        const parsedData = createAvatarSchema.safeParse(req.body);
        if (!parsedData.success) {
            return res.status(400).json({ error: parsedData.error.issues })
        }
        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated" });
        }

        const avatar = await prisma.avatar.create({
            data: {
                imageUrl: parsedData.data.imageUrl,
                name: parsedData.data.name,
            }
        })

        res.status(201).json({ avatarId: avatar.id })
    }
    catch (error) {
        console.error("Create avatar error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
})

//create a map
adminRouter.post("/map", adminMiddleware, async (req, res) => {
    try {
        const parsedData = createMapSchema.safeParse(req.body);
        if (!parsedData.success) {
            return res.status(400).json({ error: parsedData.error.issues })
        }

        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated" });
        }

        const map = await prisma.map.create({
            data: {
                name: parsedData.data.name,
                width: parseInt(parsedData.data.dimensions.split("x")[0]),
                height: parseInt(parsedData.data.dimensions.split("x")[1]),
                thumbnail: parsedData.data.thumbnail,
                MapElement: {
                    create: parsedData.data.defaultElements?.map(e => ({
                        elementId: e.elementId,
                        x: e.x,
                        y: e.y,
                    })) || []
                }
            }
        })

        res.status(201).json({
            mapId: map.id
        });
    }
    catch (error) {
        console.error("Create map error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
})