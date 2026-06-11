// src/socket/index.ts
import { Server as HTTPServer } from 'http'
import { Server, Socket } from 'socket.io'
import { ClientToServerEvents, ServerToClientEvents, SocketData } from '../types/socket.types'
import { verifyToken } from '../utils/jwt.utils'
import { User } from '../models/User.model'
import { env } from '../config/env'
import { Types } from 'mongoose'
import { setupPresenceHandlers } from './presence.socket'
import { setupEmergencyHandlers } from './emergency.socket'
import { setupConsultationRequestHandlers } from './request.socket'
import { setupChatHandlers } from './chat.socket'
import { setupWebRTCHandlers } from './webrtc.socket'

// In-memory stores
export const onlinePsychologists = new Map<string, string>() // userId -> socketId
export const activeEmergencyRequests = new Set<string>()

export function initializeSocket(server: HTTPServer) {
  const io = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>(server, {
    cors: {
      // origin: env.CLIENT_URL,
      credentials: true
    }
  })

  // Socket auth middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token
      if (!token) {
        return next(new Error('Authentication token missing'))
      }

      const decoded = verifyToken(token, env.JWT_ACCESS_SECRET)
      const user = await User.findById((decoded as any)._id).select('-password -refreshToken')

      if (!user) {
        return next(new Error('User not found'))
      }

      // Attach user data to socket
      socket.data.userId = user._id
      socket.data.userRole = user.role
      socket.data.userName = user.name

      next()
    } catch (error) {
      console.error('Socket auth error:', error)
      next(new Error('Invalid authentication token'))
    }
  })

  // On connection
  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.data.userId} (${socket.data.userRole})`)

    // Setup all handlers
    setupPresenceHandlers(io, socket)
    setupEmergencyHandlers(io, socket)
    setupConsultationRequestHandlers(io, socket)
    setupChatHandlers(io, socket)
    setupWebRTCHandlers(io, socket)

    // On disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.data.userId}`)
      // Handle presence cleanup in presence.socket.ts
    })
  })

  return io
}
