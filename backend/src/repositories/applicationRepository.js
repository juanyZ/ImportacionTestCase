import { Application } from '../models/Application.js';

export const applicationRepository = {
  async findAll(filters = {}) {
    return Application.find(filters).sort({ createdAt: -1 }).lean();
  },

  async findById(id) {
    return Application.findById(id).lean();
  },

  async create(data) {
    const app = new Application(data);
    await app.save();
    return app.toObject();
  },

  async update(id, data) {
    return Application.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
  },

  async delete(id) {
    const result = await Application.findByIdAndDelete(id);
    return !!result;
  },

  async count(filters = {}) {
    return Application.countDocuments(filters);
  },
};
