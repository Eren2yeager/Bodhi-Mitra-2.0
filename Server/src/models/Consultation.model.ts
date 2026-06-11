// src/models/Consultation.model.ts
import { Schema, model, Document, Types } from 'mongoose';

// Define the Consultation interface
export interface IConsultation extends Document {
  patientId: Types.ObjectId;
  psychologistId: Types.ObjectId;
  status: 'pending' | 'active' | 'completed' | 'cancelled';
  type: 'chat' | 'audio' | 'video';
  startTime?: Date;
  endTime?: Date;
  duration?: number;
  notes?: string;
}

// Create the Consultation schema
const consultationSchema = new Schema<IConsultation>(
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
    status: {
      type: String,
      enum: ['pending', 'active', 'completed', 'cancelled'],
      default: 'pending',
      required: [true, 'Status is required']
    },
    type: {
      type: String,
      enum: ['chat', 'audio', 'video'],
      required: [true, 'Consultation type is required']
    },
    startTime: {
      type: Date
    },
    endTime: {
      type: Date
    },
    duration: {
      type: Number, // Duration in minutes
      min: [0, 'Duration cannot be negative']
    },
    notes: {
      type: String,
      maxlength: [1000, 'Notes cannot be more than 1000 characters']
    }
  },
  {
    timestamps: true
  }
);

// Add indexes for efficient queries
consultationSchema.index({ patientId: 1, status: 1 });
consultationSchema.index({ psychologistId: 1, status: 1 });

// Create and export the Consultation model
export const Consultation = model<IConsultation>('Consultation', consultationSchema);
