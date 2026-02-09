import { prisma } from "@repo/db/prisma";
import { Router } from "express";
import { userMiddleware } from"../../middleware/userMiddleware.js";
import { addElementSchema, createSpaceSchema, deleteElementSchema } from "../../types/schema.js";

export const spaceRouter = Router();

//create a space
spaceRouter.post("/", userMiddleware, async (req, res) => {
    try {
        const parsedData = createSpaceSchema.safeParse(req.body);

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

        const [width, height] = parsedData.data.dimensions
            .split("x")
            .map((dim) => parseInt(dim, 10));


        const space = await prisma.space.create({
            data: {
                name: parsedData.data.name,
                width: width,
                height: height,
                creatorId: req.userId, 
            },
        });

        const map = await prisma.map.findUnique({
            where: { id: parsedData.data.mapId },
        });

        if (!map && parsedData.data.mapId) {
            return res.status(400).json({ message: "Invalid mapId" });
        }

        // If mapId is provided, copy elements from the map template
        if (parsedData.data.mapId) {
            const mapElements = await prisma.mapElement.findMany({
                where: { mapId: parsedData.data.mapId },
            });

            if (mapElements.length > 0) {
                await prisma.spaceElement.createMany({
                    data: mapElements.map((me) => ({
                        spaceId: space.id,
                        elementId: me.elementId,
                        x: me.x ?? 0,
                        y: me.y ?? 0,
                    })),
                });
            }
        }

        res.status(201).json({
            message: "Space created successfully",
            spaceId: space.id,
        });
    }
    catch (error) {
        console.error("Create space error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
})

//delete a space 
//it is showing errors but the actual endpoint is working
spaceRouter.delete("/:spaceId",userMiddleware, async (req, res) => {
    try {
        const spaceid = req.params.spaceId as string;

        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated" });
        }

        const space = await prisma.space.findUnique({
            where: {
                id: spaceid
            }
        })

        if (!space) {
            return res.status(404).json({ message: "Space not found" })
        }

        if (space?.creatorId !== req.userId) {
            return res.status(403).json({ message: "Forbidden - not your space" });
        }

        //delete all elements in the space first
        await prisma.spaceElement.deleteMany({
            where: {
                spaceId: spaceid
            }
        })

        // then delete the space
        await prisma.space.delete({
            where: {
                id: spaceid
            }
        })

        res.json({ message: "Space deleted successfully" })

    } catch (error) {
        console.error("Delete space error:", error);
        res.status(500).json({ message: "Internal server error" });
    }

})

//get all spaces
spaceRouter.get("/all", async (req, res) => {
    try {
        const spaces = await prisma.space.findMany({
            select: {
                id: true,
                name: true,
                width: true,
                height: true,
                thumbnail: true,
                creator: {
                    select: {
                        username: true,
                    },
                },
            },
        });

        res.json({
            spaces: spaces.map((space) => ({
                id: space.id,
                name: space.name,
                dimensions: `${space.width}x${space.height}`,
                thumbnail: space.thumbnail,
                creator: space.creator.username,
            }))
        })

    }
    catch (error) {
        console.error("Get all spaces error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
})

//add an element to a space
spaceRouter.post("/element", userMiddleware, async (req, res) => {

    try {
        const parsedData = addElementSchema.safeParse(req.body);

        if (!parsedData.success) {
            return res.status(400).json({
                message: "Validation Error",
                errors: parsedData.error.issues
            })
        }

        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated" });
        }

        // find the space
        const space = await prisma.space.findUnique({
            where: { id: parsedData.data.spaceId },
        });

        if (!space) {
            return res.status(404).json({ message: "Space not found" });
        }

        //Verify the user owns this space
        if (space.creatorId !== req.userId) {
            return res.status(403).json({ message: "Forbidden - Not your space" });
        }

        // Verify the element exists
        const element = await prisma.element.findUnique({
            where: { id: parsedData.data.elementId },
        });

        if (!element) {
            return res.status(404).json({ message: "Element not found" });
        }

        // Add the element to the space
        const spaceElement = await prisma.spaceElement.create({
            data: {
                spaceId: parsedData.data.spaceId,
                elementId: parsedData.data.elementId,
                x: parsedData.data.x,
                y: parsedData.data.y,
            },
        });

        res.status(201).json({
            message: "Element added to space",
            spaceElementId: spaceElement.id,
        });
    }
    catch (error) {
        console.error("Add element error:", error);
        res.status(500).json({ message: "Internal server error" });
    }

})

//delete an element from a space
spaceRouter.delete("/element", userMiddleware, async (req, res) => {
    try {
        const parsedData = deleteElementSchema.safeParse(req.body);
        if (!parsedData.success) {
            return res.status(400).json({
                message: "Validation Error",
                errors: parsedData.error.issues
            })
        }
        const spaceElementId = parsedData.data.spaceElementId;

        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated" });
        }

        if (!parsedData.data.spaceElementId) {
            return res.status(400).json({ message: "spaceElementId is required" });
        }


        // Get the space element and check ownership
        const spaceElement = await prisma.spaceElement.findUnique({
            where: { id: spaceElementId },
            include: { space: true },
        });

        if (!spaceElement) {
            return res.status(404).json({ message: "Space element not found" });
        }

        if (spaceElement.space.creatorId !== req.userId) {
            return res.status(403).json({ message: "Forbidden - Not your space" });
        }

        // Delete the space element
        await prisma.spaceElement.delete({
            where: { id: spaceElementId },
        });

        res.json({ message: "Element removed from space" });
    }
    catch (error) {
        console.error("Delete element error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
})

//get a space
spaceRouter.get("/:spaceId", async (req, res) => {
    try {
        const spaceId = req.params.spaceId;

        const space = await prisma.space.findUnique({
            where: { id: spaceId },
            include: {
                elements: {
                    include: {
                        element: true,
                    },
                },
            },
        });

        if (!space) {
            return res.status(404).json({ message: "Space not found" });
        }

        res.json({
            id: space.id,
            name: space.name,
            dimensions: `${space.width}x${space.height}`,
            thumbnail: space.thumbnail,
            elements: space.elements.map((se) => ({
                id: se.id,
                elementId: se.elementId,
                imageUrl: se.element.imageUrl,
                width: se.element.width,
                height: se.element.height,
                static: se.element.static,
                x: se.x,
                y: se.y,
            })),
        });
    }
    catch (error) {
        console.error("Get space error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
})

