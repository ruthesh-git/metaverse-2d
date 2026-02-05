import { prisma } from "@repo/db/prisma";
import { Router } from "express";
import { userMiddleware } from "../../middleware/userMiddleware.js";
import { updateMetadataSchema } from "../../types/schema.js";

export const userRouter = Router();

//update metadata
userRouter.post("/metadata", userMiddleware, async (req, res) => {
    try {
        const parsedData = updateMetadataSchema.safeParse(req.body);

        //if validation fails
        if (!parsedData.success) {
            return res.status(400).json({
                message: "Validation Error",
                errors: parsedData.error.issues
            });
        }

        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated" });
        }

        const avatar = await prisma.avatar.findUnique({
            where: { id: parsedData.data.avatarId }
        });

        if (!avatar) {
            return res.status(400).json({ "message": "Avatar not found" });
        }

        await prisma.user.update({
            where: {
                id: req.userId,
            },
            data: {
                avatarId: avatar.id,
            }
        })
        res.json({ "message": "metadata updated" });
    }
    catch (error) {
        console.error("Update metadata error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
})

//get other user metadata
userRouter.get("/metadata/bulk", async (req, res) => {
    try {
        const userIds = req.query.ids as string;
        if (!userIds) {
            return res.status(400).json({ message: "ids qurey parameter is required" });
        }

        const userIdArray = userIds.split(",").filter(id => id.trim() !== "");
        if (userIdArray.length === 0) {
            return res.status(400).json({ message: "At least one user ID is required" });
        }

        // add a limit to prevent too many IDs being processed
        if (userIdArray.length > 100) {
            return res.status(400).json({ message: "Maximum 100 user IDs allowed" });
        }
        console.log(userIdArray);

        const users = await prisma.user.findMany({
            where: {
                id: {
                    in: userIdArray,
                },
            },
            select: {
                username: true,
                avatar: {
                    select: {
                        id: true,
                        imageUrl: true,
                        name: true,
                    },
                },
            },
        })

        res.json({
            avatars: users.map((user) => ({
                username: user.username,
                avatarId: user.avatar?.id,
                avatarUrl: user.avatar?.imageUrl,
            })),
        });
    }
    catch (error) {
        console.error("Bulk metadata error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
})
