// src/socket/chat.socket.ts
import { Server, Socket } from 'socket.io'
import { ClientToServerEvents, ServerToClientEvents, SocketData } from '../types/socket.types'
import { Consultation } from '../models/Consultation.model'
import { Message } from '../models/Message.model'
import type { HydratedDocument } from 'mongoose'
import type { IMessage } from '../models/Message.model'

export function setupChatHandlers(
  io: Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>,
  socket: Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>
) {
  // Join consultation room
  socket.on('chat:join', async (data) => {
    const { consultationId } = data
    const roomName = `consultation:${consultationId}`

    // Verify user is part of this consultation
    const consultation = await Consultation.findById(consultationId)
    if (!consultation) {
      socket.emit('error', { message: 'Consultation not found' })
      return
    }

    const isParticipant = 
      consultation.patientId.toString() === socket.data.userId.toString() ||
      consultation.psychologistId.toString() === socket.data.userId.toString()

    if (!isParticipant) {
      socket.emit('error', { message: 'Not authorized to join this consultation' })
      return
    }

    // Join room
    socket.join(roomName)
    console.log(`User ${socket.data.userId} joined room ${roomName}`)

    // Update consultation status to active
    if (consultation.status === 'pending') {
      consultation.status = 'active'
      consultation.startTime = new Date()
      await consultation.save()
    }
  })

  // Send message
  socket.on('chat:message', async (data) => {
    const { consultationId, content, type, fileUrl, fileName } = data
    const roomName = `consultation:${consultationId}`

    // Verify user is part of this consultation
    const consultation = await Consultation.findById(consultationId)
    if (!consultation) {
      socket.emit('error', { message: 'Consultation not found' })
      return
    }

    const isParticipant = 
      consultation.patientId.toString() === socket.data.userId.toString() ||
      consultation.psychologistId.toString() === socket.data.userId.toString()

    if (!isParticipant) {
      socket.emit('error', { message: 'Not authorized to send messages' })
      return
    }

    // Create message
    const message = await Message.create({
      consultationId,
      senderId: socket.data.userId,
      content,
      type,
      fileUrl,
      fileName
    }) as HydratedDocument<IMessage>

    // Populate sender
    await message.populate('senderId', 'name avatar')

    // Emit to room
    io.to(roomName).emit('chat:message', message)
  })

  // Typing
  socket.on('chat:typing', (data) => {
    const { consultationId } = data
    const roomName = `consultation:${consultationId}`
    socket.to(roomName).emit('chat:typing', { userId: socket.data.userId.toString() })
  })

  // Stop typing
  socket.on('chat:stop_typing', (data) => {
    const { consultationId } = data
    const roomName = `consultation:${consultationId}`
    socket.to(roomName).emit('chat:stop_typing', { userId: socket.data.userId.toString() })
  })

  // Read messages
  socket.on('chat:read', async (data) => {
    const { consultationId, messageIds } = data
    const roomName = `consultation:${consultationId}`

    // Update messages
    await Message.updateMany(
      { _id: { $in: messageIds }, senderId: { $ne: socket.data.userId.toString() } },
      { isRead: true }
    )

    // Emit to room
    io.to(roomName).emit('chat:read', { messageIds, readerId: socket.data.userId.toString() })
  })

  // End consultation
  socket.on('chat:end', async (data) => {
    const { consultationId } = data
    const roomName = `consultation:${consultationId}`

    // Verify user is part of this consultation
    const consultation = await Consultation.findById(consultationId)
    if (!consultation) {
      socket.emit('error', { message: 'Consultation not found' })
      return
    }

    const isParticipant = 
      consultation.patientId.toString() === socket.data.userId.toString() ||
      consultation.psychologistId.toString() === socket.data.userId.toString()

    if (!isParticipant) {
      socket.emit('error', { message: 'Not authorized to end this consultation' })
      return
    }

    // Update consultation
    consultation.status = 'completed'
    consultation.endTime = new Date()
    if (consultation.startTime) {
      consultation.duration = Math.floor((consultation.endTime.getTime() - consultation.startTime.getTime()) / 60000) // minutes
    }
    await consultation.save()

    // Emit to room
    io.to(roomName).emit('chat:ended', { consultationId })

    // Leave room
    socket.leave(roomName)
  })
}
