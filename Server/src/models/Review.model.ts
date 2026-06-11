// src/models/Review.model.ts
import { Schema, model, Document, Types } from 'mongoose';
import { User } from './User.model';

// Define the Review interface
export interface IReview extends Document {
  consultationId: Types.ObjectId;
  patientId: Types.ObjectId;
  psychologistId: Types.ObjectId;
  rating: number;
  comment?: string;
}

// Create the Review schema
const reviewSchema = new Schema<IReview>(
  {
    consultationId: {
      type: Schema.Types.ObjectId,
      ref: 'Consultation',
      required: [true, 'Consultation ID is required'],
      unique: true // One review per consultation
    },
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
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot be more than 5']
    },
    comment: {
      type: String,
      maxlength: [500, 'Comment cannot be more than 500 characters']
    }
  },
  {
    timestamps: true
  }
);

// Add indexes
reviewSchema.index({ psychologistId: 1 });

// Post-save hook to update psychologist's average rating and total reviews
reviewSchema.post('save', async function () {
  try {
    // Calculate average rating and total reviews using aggregation
    const result = await Review.aggregate([
      { $match: { psychologistId: this.psychologistId } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 }
        }
      }
    ]);

    if (result.length > 0) {
      // Update the psychologist's averageRating and totalReviews
      await User.findByIdAndUpdate(
        this.psychologistId,
        {
          averageRating: parseFloat(result[0].avgRating.toFixed(1)),
          totalReviews: result[0].reviewCount
        },
        { new: true }
      );
    }
  } catch (error) {
    console.error('Error updating psychologist ratings:', error);
  }
});

// Create and export the Review model
export const Review = model<IReview>('Review', reviewSchema);
