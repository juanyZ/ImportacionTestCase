import mongoose from 'mongoose';

const stepSchema = new mongoose.Schema({
  order: { type: Number, required: true },
  action: { type: String, required: true },
  expected: { type: String, default: '' },
});

const testCaseSchema = new mongoose.Schema(
  {
    testCaseId: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    preconditions: { type: String, default: '' },
    steps: [stepSchema],
    testData: { type: String, default: '' },
    expectedResult: { type: String, default: '' },
    actualResult: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Not Run', 'Passed', 'Failed', 'Blocked'],
      default: 'Not Run',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    severity: { type: String, default: '' },
    testType: {
      type: String,
      enum: ['functional', 'negative', 'validation', 'ui', 'integration', 'regression', ''],
      default: '',
    },
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Module',
      required: true,
    },
    releaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Release',
      default: null,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
    },
    author: { type: String, default: '' },
    version: { type: Number, default: 1 },
  },
  { timestamps: true }
);

testCaseSchema.index({ applicationId: 1 });
testCaseSchema.index({ moduleId: 1 });
testCaseSchema.index({ releaseId: 1 });
testCaseSchema.index({ testCaseId: 1, applicationId: 1 }, { unique: true });
testCaseSchema.index({ status: 1, priority: 1 });

export const TestCase = mongoose.model('TestCase', testCaseSchema);
