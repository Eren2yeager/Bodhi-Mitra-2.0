// src/socket/webrtc.socket.ts
import { Server, Socket } from 'socket.io'
import { ClientToServerEvents, ServerToClientEvents, SocketData } from '../types/socket.types'

export function setupWebRTCHandlers(
  io: Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>,
  socket: Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>
) {
  // Relay WebRTC offer
  socket.on('webrtc:offer', (data) => {
    const { targetSocketId, offer } = data
    io.to(targetSocketId).emit('webrtc:offer', { fromSocketId: socket.id, offer })
  })

  // Relay WebRTC answer
  socket.on('webrtc:answer', (data) => {
    const { targetSocketId, answer } = data
    io.to(targetSocketId).emit('webrtc:answer', { fromSocketId: socket.id, answer })
  })

  // Relay ICE candidate
  socket.on('webrtc:ice-candidate', (data) => {
    const { targetSocketId, candidate } = data
    io.to(targetSocketId).emit('webrtc:ice-candidate', { fromSocketId: socket.id, candidate })
  })

  // Relay end call
  socket.on('webrtc:end-call', (data) => {
    const { targetSocketId } = data
    io.to(targetSocketId).emit('webrtc:end-call', { fromSocketId: socket.id })
  })

  // Relay call rejected
  socket.on('webrtc:call-rejected', (data) => {
    const { targetSocketId } = data
    io.to(targetSocketId).emit('webrtc:call-rejected', { fromSocketId: socket.id })
  })
}
