import z from "zod";

export const signUpSchema = z.object({
    username: z.string(),
    password: z.string().min(8),
    type: z.enum(['user', 'admin']),
})

export const signInSchema = z.object({
    username: z.string(),
    password: z.string().min(8),
})

export const updateMetadataSchema = z.object({
    avatarId: z.string(),
})

export const createSpaceSchema = z.object({
    name: z.string().min(3),
    dimensions: z.string().regex(/^[0-9]{1,4}x[0-9]{1,4}$/),
    mapId: z.string(),
})

export const addElementSchema = z.object({
    spaceId: z.string(),
    elementId: z.string(),
    x: z.number().int().min(0),
    y: z.number().int().min(0),
});

export const createElementSchema = z.object({
    imageUrl: z.string(),
    height: z.number(),
    width: z.number(),
    static: z.boolean(),
})

export const updateElementSchema = z.object({
    imageUrl: z.string()
})

export const createAvatarSchema = z.object({
    imageUrl: z.string(),
    name: z.string().min(3),
})

export const deleteElementSchema = z.object({
    spaceElementId: z.string(),
})

export const createMapSchema = z.object({
    thumbnail: z.string().url({ message: "Invalid thumbnail URL" }),
    dimensions: z.string().regex(/^[0-9]{1,4}x[0-9]{1,4}$/),
    name: z.string().min(3),
    defaultElements: z.array(z.object({
        elementId: z.string(),
        x: z.number().int().min(0).max(1000),
        y: z.number().int().min(0).max(1000),
    })).max(200)
})

declare global {
    namespace Express {
        export interface Request {
            role: "Admin" | "User",
            userId: string
        }
    }
}