import { WebSocket } from "ws";
import { RoomManager } from "./RoomManager.js";
import type { OutgoingMessage } from "./types.js";
import { prisma } from "@repo/db/prisma";
import jwt from "jsonwebtoken";
import { th } from "zod/locales";

function getRandomId(length: number) {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    const charactersLength = characters.length;
    for (let i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() * charactersLength));
    }
    return result;
}

const JWT_SECRET = process.env.JWT_SECRET || "ruthehsfhsdfh";

interface JwtPayload {
    userId: string;
    role: string;
}

export class User {
    public id: string
    public userId?: string;
    private spaceId?: string;
    private x: number;
    private y: number;

    constructor(private ws: WebSocket) {
        this.id = getRandomId(10);
        this.x = 0;
        this.y = 0;
        this.initHandlers();
    }


    initHandlers() {
        this.ws.on("message", async (data) => {
            try {
                const parsedData = JSON.parse(data.toString());
                console.log(parsedData)
                switch (parsedData.type) {
                    case "join":
                        await this.handleJoin(parsedData.payload);
                        break;

                    case "move":
                        this.handleMove(parsedData.payload);
                        break;

                    case "leave":
                        this.handleLeave();
                        break;

                    default:
                        this.send({
                            type: "error",
                            payload: { message: "Unknown message type" },
                        });
                }
            } catch (error) {
                console.error("Message handling error:", error);
                this.send({
                    type: "error",
                    payload: { message: "Invalid message format" },
                });
            }
        });

        this.ws.on("close", () => {
            this.handleLeave();
        });
    }

    private async handleJoin(payload: { spaceId: string; token: string }) {
        try {
            const decoded = jwt.verify(payload.token, JWT_SECRET) as JwtPayload;
            this.userId = decoded.userId;

            const space = await prisma.space.findUnique({
                where: { id: payload.spaceId },
            });

            if (!space) {
                this.send({
                    type: "error",
                    payload: { message: "Space not found" },
                });
                this.ws.close();
                return;
            }

            this.spaceId = payload.spaceId;

            this.x = Math.floor(Math.random() * space.width);
            this.y = Math.floor(Math.random() * space.height);

            //add user to room
            RoomManager.getInstance().addUserToRoom(this.spaceId, this);

            const existingUsers = RoomManager.getInstance()
                .rooms.get(this.spaceId)
                ?.filter(u => u.id !== this.id)
                .map(u => ({
                    id: u.id,
                    x: u.x,
                    y: u.y,
                })) ?? [];

            this.send({
                type: "space-joined",
                payload: {
                    spawn: { x: this.x, y: this.y },
                    users: existingUsers,
                },
            });

            //broadcast user-joined to other users in the room
            RoomManager.getInstance().broadcast({
                type: "user-joined",
                payload: {
                    userId: this.id,
                    x: this.x,
                    y: this.y,
                },
            }, this, this.spaceId);

        }

        catch (error) {
            console.error("Join error:", error);
            this.send({
                type: "error",
                payload: { message: "Authentication failed" },
            });
            this.ws.close();
        }
    }

    private handleMove(payload: { x: number; y: number }) {
        if (!this.spaceId) {
            this.send({
                type: "error",
                payload: { message: "Not in a space" }
            });
            return;
        }

        const xDisplacement = Math.abs(this.x - payload.x);
        const yDisplacement = Math.abs(this.y - payload.y);


        // the following if condition ensures that the character movement is 1 square 
        // horizontally or vertically
        if ((xDisplacement === 1 && yDisplacement === 0) ||
            (xDisplacement === 0 && yDisplacement === 1)) {
            this.x = payload.x;
            this.y = payload.y;

            //broadcast the movement to others
            RoomManager.getInstance().broadcast(
                {
                    type: "movement",
                    payload: {
                        x: this.x,
                        y: this.y,
                        userId: this.id,
                    },
                },
                this,
                this.spaceId
            );
        }

        else {
            // Reject invalid movement
            this.send({
                type: "movement-rejected",
                payload: {
                    x: this.x,
                    y: this.y,
                },
            });
        }
    }

    private handleLeave() {
    if (this.spaceId) {
      // Broadcast user-left to other users
      RoomManager.getInstance().broadcast(
        {
          type: "user-left",
          payload: {
            userId: this.id,
          },
        },
        this,
        this.spaceId
      );

      // Remove user from room
      RoomManager.getInstance().removeUserFromRoom(this.spaceId, this);
    }
  }


    send(payload: OutgoingMessage) {
        if (this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(payload));
        }
    }

    destroy() {
    this.handleLeave();
    this.ws.close();
  }
}