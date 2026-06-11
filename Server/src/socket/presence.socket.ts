// src/socket/presence.socket.ts
import { Server, Socket } from 'socket.io'
import { ClientToServerEvents, ServerToClientEvents, SocketData } from '../types/socket.types'
import { User } from '../models/User.model'
import { onlinePsychologists } from './index'

export function setupPresenceHandlers(
  io: Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>,
  socket: Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>
) {
  // Handle psychologist online
  if (socket.data.userRole === 'psychologist') {
    // Add to online map
    onlinePsychologists.set(socket.data.userId.toString(), socket.id)
    // Update DB
    User.findByIdAndUpdate(socket.data.userId, { isOnline: true }).catch(console.error)
    // Broadcast to all
    io.emit('psychologist:status', { psychologistId: socket.data.userId.toString(), isOnline: true })
  }

  // Handle patient connected
  socket.on('patient:connected', async () => {
    if (socket.data.userRole === 'patient') {
      await User.findByIdAndUpdate(socket.data.userId, { isOnline: true }).catch(console.error)
    }
  })

  // Handle disconnect
  socket.on('disconnect', async () => {
    if (socket.data.userRole === 'psychologist') {
      // Remove from online map
      onlinePsychologists.delete(socket.data.userId.toString())
      // Update DB
      await User.findByIdAndUpdate(socket.data.userId, { isOnline: false }).catch(console.error)
      // Broadcast to all
      io.emit('psychologist:status', { psychologistId: socket.data.userId.toString(), isOnline: false })
    } else {
      await User.findByIdAndUpdate(socket.data.userId, { isOnline: false }).catch(console.error)
    }
  })
}
