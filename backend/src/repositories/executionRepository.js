import { TestCaseExecution } from '../models/TestCaseExecution.js';

export const executionRepository = {
  async findByReleaseId(releaseId, options = {}) {
    const { sort = { updatedAt: -1 } } = options;
    return TestCaseExecution.find({ releaseId })
      .sort(sort)
      .populate({ path: 'testCaseId', populate: { path: 'moduleId' } })
      .lean();
  },

  async findById(id) {
    return TestCaseExecution.findById(id).populate('testCaseId').lean();
  },

  async findByTestCaseAndRelease(testCaseId, releaseId) {
    return TestCaseExecution.findOne({ testCaseId, releaseId }).lean();
  },

  async create(data) {
    const doc = new TestCaseExecution(data);
    await doc.save();
    return doc.toObject();
  },

  async createMany(docs) {
    const inserted = await TestCaseExecution.insertMany(docs);
    return inserted.map((d) => d.toObject());
  },

  async update(id, data) {
    return TestCaseExecution.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
  },

  async deleteByReleaseId(releaseId) {
    const result = await TestCaseExecution.deleteMany({ releaseId });
    return result.deletedCount;
  },
};
