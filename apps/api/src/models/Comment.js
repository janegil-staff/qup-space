// apps/api/src/models/Comment.js
import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const commentSchema = new mongoose.Schema(
  {
    workspace: { type: ObjectId, ref: 'Workspace', required: true },
    project: { type: ObjectId, ref: 'Project', required: true },
    task: { type: ObjectId, ref: 'Task', required: true },
    author: { type: ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, maxlength: 5000 },
    /** People @mentioned in the body (members of the workspace when it was written). */
    mentions: [{ type: ObjectId, ref: 'User' }],
    editedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  },
);

commentSchema.index({ task: 1, createdAt: 1 });
commentSchema.index({ workspace: 1 });

export const Comment = mongoose.models.Comment || mongoose.model('Comment', commentSchema);
