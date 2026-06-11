// src/socket/request.socket.ts
import { Server, Socket } from 'socket.io'
import { ClientToServerEvents, ServerToClientEvents, SocketData } from '../types/socket.types'
import { ConsultationRequest } from '../models/ConsultationRequest.model'
import { Consultation } from '../models/Consultation.model'
import { Notification } from '../models/Notification.model'
import { onlinePsychologists } from './index'
import type { HydratedDocument } from 'mongoose'
import type { IConsultationRequest } from '../models/ConsultationRequest.model'

export function setupConsultationRequestHandlers(
  io: Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>,
  socket: Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>
) {
  // On psychologist connection, send pending requests
  if (socket.data.userRole === 'psychologist') {
    const sendPendingRequests = async () => {
      const pendingRequests = await ConsultationRequest.find({
        psychologistId: socket.data.userId.toString(),
        status: 'pending'
      }).populate('patientId', 'name')
      socket.emit('consultation:request:pending', { requests: pendingRequests })
    }
    sendPendingRequests().catch(console.error)
  }

  // Patient sends consultation request
  socket.on('consultation:request', async (data) => {
    if (socket.data.userRole !== 'patient') {
      socket.emit('error', { message: 'Only patients can send consultation requests' })
      return
    }

    const { psychologistId, type, message } = data

    // Check one active request rule
    const existingPending = await ConsultationRequest.findOne({
      patientId: socket.data.userId.toString(),
      status: 'pending'
    })
    if (existingPending) {
      socket.emit('error', { message: 'You already have a pending request. Cancel it first.' })
      return
    }

    // Create request
    const request = await ConsultationRequest.create({
      patientId: socket.data.userId,
      psychologistId,
      type,
      message,
      expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000) // 48 hours
    }) as HydratedDocument<IConsultationRequest>

    // Populate patient name
    await request.populate('patientId', 'name')

    // Check if psychologist is online
    const psychologistSocketId = onlinePsychologists.get(psychologistId)
    if (psychologistSocketId) {
      // Emit to psychologist
      io.to(psychologistSocketId).emit('consultation:request:incoming', {
        requestId: request._id.toString(),
        patientName: (request.patientId as any).name,
        type,
        message,
        timestamp: request.createdAt
      })

      // Create notification
      await Notification.create({
        recipientId: psychologistId,
        type: 'consultation_request',
        title: 'New Consultation Request',
        body: `${(request.patientId as any).name} has requested a consultation`,
        data: { requestId: request._id }
      })
    }
  })

  // Psychologist accepts request
  socket.on('consultation:request:accepted', async (data) => {
    if (socket.data.userRole !== 'psychologist') {
      socket.emit('error', { message: 'Only psychologists can accept requests' })
      return
    }

    const { requestId } = data

    // Find and update request
    const request = await ConsultationRequest.findById(requestId) as HydratedDocument<IConsultationRequest> | null
    if (!request || request.status !== 'pending' || request.psychologistId.toString() !== socket.data.userId.toString()) {
      socket.emit('error', { message: 'Request not found or not pending' })
      return
    }

    request.status = 'accepted'
    await request.save()

    // Create consultation
    const consultation = await Consultation.create({
      patientId: request.patientId,
      psychologistId: request.psychologistId,
      status: 'pending',
      type: request.type
    })

    // Find patient socket
    let patientSocketId: string | null = null
    const sockets = await io.fetchSockets()
    for (const s of sockets) {
      if (s.data.userId.toString() === request.patientId.toString()) {
        patientSocketId = s.id
        break
      }
    }

    // Notify patient if online
    if (patientSocketId) {
      io.to(patientSocketId).emit('consultation:request:accepted', {
        requestId,
        consultationId: consultation._id.toString(),
        psychologistName: socket.data.userName
      })
    }

    // Create notification for patient
    await Notification.create({
      recipientId: request.patientId,
      type: 'consultation_request_accepted',
      title: 'Request Accepted',
      body: `${socket.data.userName} has accepted your consultation request`,
      data: { consultationId: consultation._id }
    })
  })

  // Psychologist declines request
  socket.on('consultation:request:declined', async (data) => {
    if (socket.data.userRole !== 'psychologist') {
      socket.emit('error', { message: 'Only psychologists can decline requests' })
      return
    }

    const { requestId } = data

    // Find and update request
    const request = await ConsultationRequest.findById(requestId) as HydratedDocument<IConsultationRequest> | null
    if (!request || request.status !== 'pending' || request.psychologistId.toString() !== socket.data.userId.toString()) {
      socket.emit('error', { message: 'Request not found or not pending' })
      return
    }

    request.status = 'declined'
    await request.save()

    // Find patient socket
    let patientSocketId: string | null = null
    const sockets = await io.fetchSockets()
    for (const s of sockets) {
      if (s.data.userId.toString() === request.patientId.toString()) {
        patientSocketId = s.id
        break
      }
    }

    // Notify patient if online
    if (patientSocketId) {
      io.to(patientSocketId).emit('consultation:request:declined', {
        requestId,
        psychologistName: socket.data.userName
      })
    }

    // Create notification for patient
    await Notification.create({
      recipientId: request.patientId,
      type: 'consultation_request_declined',
      title: 'Request Declined',
      body: `${socket.data.userName} has declined your consultation request`,
      data: { requestId }
    })
  })

  // Patient cancels request
  socket.on('consultation:request:cancelled', async (data) => {
    if (socket.data.userRole !== 'patient') {
      socket.emit('error', { message: 'Only patients can cancel requests' })
      return
    }

    const { requestId } = data

    // Find and update request
    const request = await ConsultationRequest.findById(requestId) as HydratedDocument<IConsultationRequest> | null
    if (!request || request.status !== 'pending' || request.patientId.toString() !== socket.data.userId.toString()) {
      socket.emit('error', { message: 'Request not found or not pending' })
      return
    }

    request.status = 'expired' // Using expired for cancelled to avoid adding new enum
    await request.save()

    // Check if psychologist is online and notify to dismiss
    const psychologistSocketId = onlinePsychologists.get(request.psychologistId.toString())
    if (psychologistSocketId) {
      // For now, we'll just rely on DB refresh, but we could add a dismiss event
    }
  })
}
