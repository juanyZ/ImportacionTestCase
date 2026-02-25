import { Module } from '../models/Module.js';

export const moduleRepository = {
  async findByApplicationId(applicationId) {
    return Module.find({ applicationId }).sort({ name: 1 }).lean();
  },

  async findById(id) {
    return Module.findById(id).lean();
  },

  async create(data) {
    const mod = new Module(data);
    await mod.save();
    return mod.toObject();
  },

  async update(id, data) {
    return Module.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
  },

  async delete(id) {
    const result = await Module.findByIdAndDelete(id);
    return !!result;
  },

  async deleteByApplicationId(applicationId) {
    const result = await Module.deleteMany({ applicationId });
    return result.deletedCount;
  },
};
