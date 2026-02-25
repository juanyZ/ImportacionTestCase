import { Release } from '../models/Release.js';

export const releaseRepository = {
  async findByApplicationId(applicationId) {
    return Release.find({ applicationId }).sort({ version: -1 }).lean();
  },

  async findById(id) {
    return Release.findById(id).lean();
  },

  async create(data) {
    const release = new Release(data);
    await release.save();
    return release.toObject();
  },

  async update(id, data) {
    return Release.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
  },

  async delete(id) {
    const result = await Release.findByIdAndDelete(id);
    return !!result;
  },

  async deleteByApplicationId(applicationId) {
    const result = await Release.deleteMany({ applicationId });
    return result.deletedCount;
  },
};
