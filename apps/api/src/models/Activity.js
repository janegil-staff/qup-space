// apps/api/src/models/Activity.js
import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

/**
 * One change to a task, e.g. { type: 'status', data: { from: 'To do', to: 'Done' } }.
 * Names are stored as they were at the time, so history reads correctly after renames.
 */
const activitySchema = new mongoose.Schema(
  {
    workspace: { type: ObjectId, ref: 'Workspace', required: true },
    project: { type: ObjectId, ref: 'Project', required: true },
    task: { type: ObjectId, ref: 'Task', required: true },
    actor: { type: ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      required: true,
      enum: [
        'created',
        'title',
        'status',
        'priority',
        'assignees',
        'due',
        'labels',
        'description',
        'comment',
      ],
    },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    // Keep empty `data` objects ({}), which Mongoose would otherwise drop on save.
    minimize: false,
    toJSON: {
      versionKey: false,
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        ret.data ??= {};
        return ret;
      },
    },
  },
);

activitySchema.index({ task: 1, createdAt: 1 });
activitySchema.index({ workspace: 1 });

export const Activity = mongoose.models.Activity || mongoose.model('Activity', activitySchema);
