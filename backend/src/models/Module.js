import mongoose from 'mongoose';

const moduleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
    },
  },
  { timestamps: true }
);

moduleSchema.index({ applicationId: 1 });
moduleSchema.index({ applicationId: 1, name: 1 }, { unique: true });

export const Module = mongoose.model('Module', moduleSchema);
