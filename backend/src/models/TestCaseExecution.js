import mongoose from 'mongoose';

const executionSchema = new mongoose.Schema(
  {
    testCaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TestCase',
      required: true,
    },
    releaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Release',
      required: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
    },
    status: {
      type: String,
      enum: ['Not Run', 'Passed', 'Failed', 'Blocked'],
      default: 'Not Run',
    },
    actualResult: { type: String, default: '' },
  },
  { timestamps: true }
);

executionSchema.index({ releaseId: 1 });
executionSchema.index({ testCaseId: 1, releaseId: 1 }, { unique: true });

export const TestCaseExecution = mongoose.model('TestCaseExecution', executionSchema);
