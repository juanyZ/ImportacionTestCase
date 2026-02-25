import mongoose from 'mongoose';

const releaseSchema = new mongoose.Schema(
  {
    version: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
    },
    releaseDate: { type: Date, default: null },
  },
  { timestamps: true }
);

releaseSchema.index({ applicationId: 1 });
releaseSchema.index({ applicationId: 1, version: 1 }, { unique: true });

export const Release = mongoose.model('Release', releaseSchema);
