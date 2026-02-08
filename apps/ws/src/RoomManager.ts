import type { OutgoingMessage } from "./types.js";
import type { User } from "./User.js";

export class RoomManager {
    rooms: Map<string, User[]> = new Map();
    static instance: RoomManager;

    private  constructor() {
        this.rooms = new Map();
    }

    static getInstance() {
        if(!this.instance) {
            this.instance = new RoomManager() ;
        }
        return this.instance;
    }   

    public addUserToRoom(spaceId: string, user: User ) {
        if(!this.rooms.has(spaceId)) {
            this.rooms.set(spaceId, [user]);
            return;
        }
        this.rooms.set(spaceId, [...this.rooms.get(spaceId) ?? [], user]); 
    }

    public removeUserFromRoom(spaceId:string,user:User){
        if(!this.rooms.has(spaceId)){
            return;
        }

        const users = this.rooms.get(spaceId) ?? [];
        const filteredUsers = users.filter((u) => u.id !== user.id);

        if(filteredUsers.length === 0){
            //rempve empty room
            this.rooms.delete(spaceId);
        } else{
            this.rooms.set(spaceId, filteredUsers);
        }
    }

    public broadcast(message: OutgoingMessage, user: User, spaceId: string) {
        if(!this.rooms.has(spaceId)) {
            return;
        }

        this.rooms.get(spaceId)?.forEach(u => {
            if(u.id !== user.id) {    
                u.send(message);
            }   
        });
    }

}