// apps/api/src/models/Project.js
import { STATUS_CATEGORIES } from '@qup-space/shared';
import mongoose from 'mongoose';

const statusSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, maxlength: 40 },
    category: { type: String, enum: STATUS_CATEGORIES, required: true },
    color: { type: String, default: '#64748b' },
  },
  { _id: false },
);

const projectSchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    /** Short prefix for task keys, e.g. "WEB" → WEB-12. Unique per workspace, never changes. */
    key: { type: String, required: true, uppercase: true },
    description: { type: String, default: '', maxlength: 2000 },
    color: { type: String, default: '#4f46e5' },
    statuses: { type: [statusSchema], required: true },
    /** Last task number used in this project. */
    taskCounter: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    archivedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.taskCounter;
        ret.archived = Boolean(ret.archivedAt);
        return ret;
      },
    },
  },
);

projectSchema.index({ workspace: 1, key: 1 }, { unique: true });
projectSchema.index({ workspace: 1, archivedAt: 1, createdAt: 1 });

projectSchema.methods.findStatus = function findStatus(statusId) {
  return this.statuses.find((s) => s.id === statusId) || null;
};

/** The status new tasks go to: the first one in the todo category, else the first. */
projectSchema.methods.defaultStatus = function defaultStatus() {
  return this.statuses.find((s) => s.category === 'todo') || this.statuses[0];
};

export const Project = mongoose.models.Project || mongoose.model('Project', projectSchema);
