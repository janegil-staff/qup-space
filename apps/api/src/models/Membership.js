// apps/api/src/models/Membership.js
import { WORKSPACE_ROLES } from '@qup-space/shared';
import mongoose from 'mongoose';

/** A user's role in a workspace. One row per (workspace, user). */
const membershipSchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, enum: WORKSPACE_ROLES, required: true },
  },
  {
    timestamps: { createdAt: 'joinedAt', updatedAt: true },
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

membershipSchema.index({ workspace: 1, user: 1 }, { unique: true });

export const Membership =
  mongoose.models.Membership || mongoose.model('Membership', membershipSchema);
