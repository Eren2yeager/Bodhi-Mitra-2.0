// src/models/Message.model.ts
import { Schema, model, Document, Types } from 'mongoose';

// Define the Message interface
export interface IMessage extends Document {
  consultationId: Types.ObjectId;
  senderId: Types.ObjectId;
  content?: string;
  type: 'text' | 'image' | 'file';
  fileUrl?: string;
  fileName?: string;
  isRead: boolean;
}

// Create the Message schema
const messageSchema = new Schema<IMessage>(
  {
    consultationId: {
      type: Schema.Types.ObjectId,
      ref: 'Consultation',
      required: [true, 'Consultation ID is required']
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sender ID is required']
    },
    content: {
      type: String,
      trim: true
    },
    type: {
      type: String,
      enum: ['text', 'image', 'file'],
      default: 'text',
      required: [true, 'Message type is required']
    },
    fileUrl: {
      type: String
    },
    fileName: {
      type: String
    },
    isRead: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// Add index for efficient message history queries
messageSchema.index({ consultationId: 1, createdAt: -1 });

// Create and export the Message model
export const Message = model<IMessage>('Message', messageSchema);
