// src/models/Notification.model.ts
import { Schema, model, Document, Types } from 'mongoose';

// Define the Notification interface
export interface INotification extends Document {
  recipientId: Types.ObjectId;
  type: 'emergency_request' | 'consultation_accepted' | 'consultation_ended' | 'consultation_request' | 'consultation_request_accepted' | 'consultation_request_declined' | 'system';
  title: string;
  body: string;
  data?: any;
  isRead: boolean;
}

// Create the Notification schema
const notificationSchema = new Schema<INotification>(
  {
    recipientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recipient ID is required']
    },
    type: {
      type: String,
      enum: [
        'emergency_request',
        'consultation_accepted',
        'consultation_ended',
        'consultation_request',
        'consultation_request_accepted',
        'consultation_request_declined',
        'system'
      ],
      required: [true, 'Notification type is required']
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot be more than 100 characters']
    },
    body: {
      type: String,
      required: [true, 'Body is required'],
      trim: true,
      maxlength: [500, 'Body cannot be more than 500 characters']
    },
    data: {
      type: Schema.Types.Mixed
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

// Add indexes
notificationSchema.index({ recipientId: 1, isRead: 1 });
notificationSchema.index({ recipientId: 1, createdAt: -1 });

// Create and export the Notification model
export const Notification = model<INotification>('Notification', notificationSchema);
