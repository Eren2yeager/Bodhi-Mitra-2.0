// src/types/socket.types.ts
import { Types } from 'mongoose'

// Client to Server Events
export interface ClientToServerEvents {
  'patient:connected': () => void
  'emergency:request': () => void
  'emergency:accepted': (data: { requestId: string }) => void
  'emergency:cancelled': (data: { requestId: string }) => void
  'consultation:request': (data: { psychologistId: string; type: 'chat' | 'audio' | 'video'; message?: string }) => void
  'consultation:request:accepted': (data: { requestId: string }) => void
  'consultation:request:declined': (data: { requestId: string }) => void
  'consultation:request:cancelled': (data: { requestId: string }) => void
  'chat:join': (data: { consultationId: string }) => void
  'chat:message': (data: { consultationId: string; content: string; type: 'text' | 'image' | 'file'; fileUrl?: string; fileName?: string }) => void
  'chat:typing': (data: { consultationId: string }) => void
  'chat:stop_typing': (data: { consultationId: string }) => void
  'chat:read': (data: { consultationId: string; messageIds: string[] }) => void
  'chat:end': (data: { consultationId: string }) => void
  'webrtc:offer': (data: { targetSocketId: string; offer: RTCSessionDescriptionInit }) => void
  'webrtc:answer': (data: { targetSocketId: string; answer: RTCSessionDescriptionInit }) => void
  'webrtc:ice-candidate': (data: { targetSocketId: string; candidate: RTCIceCandidateInit }) => void
  'webrtc:end-call': (data: { targetSocketId: string }) => void
  'webrtc:call-rejected': (data: { targetSocketId: string }) => void
}

// Server to Client Events
export interface ServerToClientEvents {
  'psychologist:status': (data: { psychologistId: string; isOnline: boolean }) => void
  'emergency:incoming': (data: { requestId: string; patientSocketId: string; timestamp: number }) => void
  'emergency:matched': (data: { consultationId: string; psychologistId: string; psychologistName: string }) => void
  'emergency:taken': (data: { requestId: string }) => void
  'emergency:already_taken': (data: { requestId: string }) => void
  'emergency:cancelled': (data: { requestId: string }) => void
  'emergency:timeout': (data: { requestId: string }) => void
  'consultation:request:incoming': (data: { requestId: string; patientName: string; type: 'chat' | 'audio' | 'video'; message?: string; timestamp: Date }) => void
  'consultation:request:accepted': (data: { requestId: string; consultationId: string; psychologistName: string }) => void
  'consultation:request:declined': (data: { requestId: string; psychologistName: string }) => void
  'consultation:request:pending': (data: { requests: any[] }) => void
  'chat:message': (data: any) => void
  'chat:typing': (data: { userId: string }) => void
  'chat:stop_typing': (data: { userId: string }) => void
  'chat:read': (data: { messageIds: string[]; readerId: string }) => void
  'chat:ended': (data: { consultationId: string }) => void
  'webrtc:offer': (data: { fromSocketId: string; offer: RTCSessionDescriptionInit }) => void
  'webrtc:answer': (data: { fromSocketId: string; answer: RTCSessionDescriptionInit }) => void
  'webrtc:ice-candidate': (data: { fromSocketId: string; candidate: RTCIceCandidateInit }) => void
  'webrtc:end-call': (data: { fromSocketId: string }) => void
  'webrtc:call-rejected': (data: { fromSocketId: string }) => void
  error: (data: { message: string; code?: string }) => void
}

// Socket Data (attached to socket instance)
export interface SocketData {
  userId: Types.ObjectId
  userRole: 'patient' | 'psychologist' | 'admin'
  userName: string
}
