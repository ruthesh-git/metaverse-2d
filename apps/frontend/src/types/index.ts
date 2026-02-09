export interface User {
  id: string;
  username: string;
  x: number;
  y: number;
  avatarUrl?: string;
}

export interface Space {
  id: string;
  name: string;
  dimensions: string;
  thumbnail?: string;
  creator: string;
}

export interface Element {
  id: string;
  imageUrl: string;
  width: number;
  height: number;
  static: boolean;
  x?: number;
  y?: number;
}

export interface Avatar {
  id: string;
  imageUrl?: string;
  name?: string;
}

// WebSocket message types
export interface SpaceJoinedMessage {
  spawn: { x: number; y: number };
  users: User[];
}

export interface UserJoinedMessage {
  userId: string;
  x: number;
  y: number;
}

export interface MovementMessage {
  userId: string;
  x: number;
  y: number;
}

export interface UserLeftMessage {
  userId: string;
}

export interface MovementRejectedMessage {
  x: number;
  y: number;
}