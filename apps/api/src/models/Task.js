// apps/api/src/models/Task.js
import { PRIORITIES } from '@qup-space/shared';
import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const taskSchema = new mongoose.Schema(
  {
    workspace: { type: ObjectId, ref: 'Workspace', required: true },
    project: { type: ObjectId, ref: 'Project', required: true },
    /** Sequential per project; `key` is e.g. "WEB-12". */
    number: { type: Number, required: true },
    key: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '', maxlength: 20000 },
    status: { type: String, required: true },
    priority: { type: String, enum: PRIORITIES, default: 'none' },
    assignees: [{ type: ObjectId, ref: 'User' }],
    labels: [{ type: String, trim: true, maxlength: 30 }],
    dueDate: { type: Date, default: null },
    /** Position inside its status column (fractional ranking). */
    order: { type: Number, required: true },
    parent: { type: ObjectId, ref: 'Task', default: null },
    createdBy: { type: ObjectId, ref: 'User', required: true },
    completedAt: { type: Date, default: null },
    /** When the "due today" push was sent, so it goes out once per due date. */
    dueReminderAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.dueReminderAt;
        return ret;
      },
    },
  },
);

taskSchema.index({ project: 1, number: 1 }, { unique: true });
taskSchema.index({ project: 1, status: 1, order: 1 });
taskSchema.index({ workspace: 1, assignees: 1, completedAt: 1 });
taskSchema.index({ parent: 1 });

export const Task = mongoose.models.Task || mongoose.model('Task', taskSchema);
