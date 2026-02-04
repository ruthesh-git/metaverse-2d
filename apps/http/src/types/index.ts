import z from "zod";

export const signUpSchema = z.object({
    username : z.string(),
    password : z.string().min(8),
    type : z.enum(['user','admin']),
})

export const signInSchema = z.object({
    username : z.string(),
    password : z.string().min(8),
})

export const updateMetadataSchema = z.object({
    avatarId : z.string(),
})

export const createSpaceSchema =  z.object({
    name : z.string().min(3),
    description : z.string().min(10),
    dimensions : z.string().regex(/^[0-9]{1,4}x[0-9]{1,4}$/), 
    mapId : z.string(),
})

export const addElementSchema = z.object({
    spaceId : z.string(),
    elementId : z.string(),
    length : z.number(),
    breadth : z.number(),

})

export const createElementSchema = z.object({
    imageUrl : z.string(),
    length : z.number(),
    breadth : z.number(),
    static : z.boolean(),
})

export const updateElementSchema = z.object({
    imageUrl : z.string()
})

export const createAvatarSchema = z.object({
    imageUrl : z.string(),
    name : z.string().min(3),
})

export const createMapSchema = z.object({
    thumbnail : z.string(),
    dimensions : z.string().regex(/^[0-9]{1,4}x[0-9]{1,4}$/), 
    defaultElements : z.array(z.object({
        elementId : z.string(),
        length : z.number(),
        breadth : z.number(),
    }))
})