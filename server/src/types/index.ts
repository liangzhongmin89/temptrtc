export interface User {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  nickname?: string;
  avatar_url?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Room {
  id: number;
  room_id: string;
  room_name: string;
  room_type: '1v1' | '1vN';
  max_participants: number;
  host_user_id: number;
  password_hash?: string;
  status: 'active' | 'ended';
  created_at: Date;
  ended_at?: Date;
}

export interface RoomParticipant {
  id: number;
  room_id: string;
  user_id: number;
  joined_at: Date;
  left_at?: Date;
}

export interface AppLog {
  id: number;
  user_id?: number;
  room_id?: string;
  level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
  message: string;
  extra_data?: any;
  created_at: Date;
}

export interface JWTPayload {
  userId: number;
  username: string;
  email: string;
}

export interface TRTCUserSigRequest {
  userId: string;
  roomId: string;
}

export interface CreateRoomRequest {
  room_name: string;
  room_type: '1v1' | '1vN';
  max_participants?: number;
  password?: string;
}

export interface JoinRoomRequest {
  room_id: string;
  password?: string;
}
