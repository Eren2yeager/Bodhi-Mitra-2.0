// src/models/ConsultationRequest.model.ts
import { Schema, model, Document, Types } from 'mongoose';
// Define the ConsultationRequest interface
export interface IConsultationRequest extends Document {
  patientId: Types.ObjectId;
  psychologistId: Types.ObjectId;
  message?: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  type: 'chat' | 'audio' | 'video';
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Create the ConsultationRequest schema
const consultationRequestSchema = new Schema<IConsultationRequest>(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient ID is required']
    },
    psychologistId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Psychologist ID is required']
    },
    message: {
      type: String,
      maxlength: [500, 'Message cannot be more than 500 characters']
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'expired'],
      default: 'pending'
    },
    type: {
      type: String,
      enum: ['chat', 'audio', 'video'],
      required: [true, 'Consultation type is required']
    },
    expiresAt: {
      type: Date,
      required: [true, 'Expiration date is required'],
      default: function() {
        const fortyEightHoursInMs = 48 * 60 * 60 * 1000;
        return new Date(Date.now() + fortyEightHoursInMs);
      }
    }
  },
  {
    timestamps: true
  }
);

// Add indexes
consultationRequestSchema.index({ patientId: 1, status: 1 });
consultationRequestSchema.index({ psychologistId: 1, status: 1 });
// TTL index to automatically delete expired requests
consultationRequestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Create and export the ConsultationRequest model
export const ConsultationRequest = model<IConsultationRequest>('ConsultationRequest', consultationRequestSchema);
