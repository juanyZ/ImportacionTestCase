import { TestCase } from '../models/TestCase.js';

export const testCaseRepository = {
  async find(filters = {}, options = {}) {
    const { sort = { updatedAt: -1 }, skip = 0, limit = 100 } = options;
    return TestCase.find(filters).sort(sort).skip(skip).limit(limit).populate('moduleId releaseId').lean();
  },

  async findById(id) {
    return TestCase.findById(id).populate('moduleId releaseId').lean();
  },

  async findByModuleId(moduleId) {
    return TestCase.find({ moduleId }).sort({ testCaseId: 1 }).lean();
  },

  async findByReleaseId(releaseId) {
    return TestCase.find({ releaseId }).sort({ testCaseId: 1 }).lean();
  },

  async findByApplicationId(applicationId, options = {}) {
    return this.find({ applicationId }, options);
  },

  async create(data) {
    const tc = new TestCase(data);
    await tc.save();
    return tc.toObject();
  },

  async createMany(docs) {
    const inserted = await TestCase.insertMany(docs);
    return inserted.map((d) => d.toObject());
  },

  async update(id, data) {
    return TestCase.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
  },

  async delete(id) {
    const result = await TestCase.findByIdAndDelete(id);
    return !!result;
  },

  async count(filters = {}) {
    return TestCase.countDocuments(filters);
  },

  async getNextTestCaseId(applicationId, prefix) {
    const regex = new RegExp(`^${prefix}-\\d+$`);
    const last = await TestCase.findOne({ applicationId, testCaseId: regex })
      .sort({ testCaseId: -1 })
      .lean();
    if (!last) return `${prefix}-001`;
    const num = parseInt(last.testCaseId.split('-').pop(), 10) + 1;
    return `${prefix}-${String(num).padStart(3, '0')}`;
  },
};
