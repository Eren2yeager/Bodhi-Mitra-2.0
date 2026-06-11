// src/socket/emergency.socket.ts
import { Server, Socket } from 'socket.io'
import { ClientToServerEvents, ServerToClientEvents, SocketData } from '../types/socket.types'
import { Consultation } from '../models/Consultation.model'
import { Notification } from '../models/Notification.model'
import { onlinePsychologists, activeEmergencyRequests } from './index'
import { v4 as uuidv4 } from 'uuid'
import type { Types } from 'mongoose'

export function setupEmergencyHandlers(
  io: Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>,
  socket: Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>
) {
  // Patient sends emergency request
  socket.on('emergency:request', async () => {
    if (socket.data.userRole !== 'patient') {
      socket.emit('error', { message: 'Only patients can send emergency requests' })
      return
    }

    // Check if patient has active consultation
    const activeConsultation = await Consultation.findOne({
      patientId: socket.data.userId.toString(),
      status: { $in: ['pending', 'active'] }
    })
    if (activeConsultation) {
      socket.emit('error', { message: 'You already have an active consultation' })
      return
    }

    const requestId = uuidv4()
    activeEmergencyRequests.add(requestId)

    // Create notifications for all online psychologists
    const psychologistPromises = Array.from(onlinePsychologists.keys()).map(async (psychologistId) => {
      await Notification.create({
        recipientId: psychologistId,
        type: 'emergency_request',
        title: 'Emergency Request',
        body: 'A patient needs immediate help',
        data: { requestId }
      })
    })
    await Promise.all(psychologistPromises)

    // Broadcast emergency to all online psychologists
    Array.from(onlinePsychologists.values()).forEach((socketId) => {
      io.to(socketId).emit('emergency:incoming', {
        requestId,
        patientSocketId: socket.id,
        timestamp: Date.now()
      })
    })

    // Timeout after 60 seconds
    const timeoutId = setTimeout(() => {
      if (activeEmergencyRequests.has(requestId)) {
        activeEmergencyRequests.delete(requestId)
        socket.emit('emergency:timeout', { requestId })
      }
    }, 60000)

    // Save timeout ID to clear on cancel/accept
    ;(socket as any).emergencyTimeouts = (socket as any).emergencyTimeouts || {}
    ;(socket as any).emergencyTimeouts[requestId] = timeoutId
  })

  // Psychologist accepts emergency
  socket.on('emergency:accepted', async (data) => {
    if (socket.data.userRole !== 'psychologist') {
      socket.emit('error', { message: 'Only psychologists can accept emergency requests' })
      return
    }

    const { requestId } = data
    if (!activeEmergencyRequests.has(requestId)) {
      socket.emit('emergency:already_taken', { requestId })
      return
    }

    // Remove from active requests
    activeEmergencyRequests.delete(requestId)

    // Find patient socket
    let patientSocketId: string | null = null
    let patientUserId: Types.ObjectId | null = null
    const sockets = await io.fetchSockets()
    for (const s of sockets) {
      if (s.data.userRole === 'patient') {
        const timeouts = (s as any).emergencyTimeouts
        if (timeouts && timeouts[requestId]) {
          patientSocketId = s.id
          patientUserId = s.data.userId
          // Clear timeout
          clearTimeout(timeouts[requestId])
          delete timeouts[requestId]
          break
        }
      }
    }

    if (!patientSocketId || !patientUserId) {
      socket.emit('error', { message: 'Patient not found' })
      return
    }

    // Create consultation
    const consultation = await Consultation.create({
      patientId: patientUserId,
      psychologistId: socket.data.userId,
      status: 'pending',
      type: 'video'
    })

    // Notify patient
    io.to(patientSocketId).emit('emergency:matched', {
      consultationId: consultation._id.toString(),
      psychologistId: socket.data.userId.toString(),
      psychologistName: socket.data.userName
    })

    // Notify other psychologists to dismiss
    Array.from(onlinePsychologists.values()).forEach((sid) => {
      if (sid !== socket.id) {
        io.to(sid).emit('emergency:taken', { requestId })
      }
    })
  })

  // Patient cancels emergency
  socket.on('emergency:cancelled', async (data) => {
    if (socket.data.userRole !== 'patient') {
      socket.emit('error', { message: 'Only patients can cancel emergency requests' })
      return
    }

    const { requestId } = data
    if (activeEmergencyRequests.has(requestId)) {
      activeEmergencyRequests.delete(requestId)
      // Clear timeout
      const timeouts = (socket as any).emergencyTimeouts
      if (timeouts && timeouts[requestId]) {
        clearTimeout(timeouts[requestId])
        delete timeouts[requestId]
      }
      // Notify all online psychologists
      Array.from(onlinePsychologists.values()).forEach((socketId) => {
        io.to(socketId).emit('emergency:cancelled', { requestId })
      })
    }
  })
}
