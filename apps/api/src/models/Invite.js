// apps/api/src/models/Invite.js
import mongoose from 'mongoose';

const inviteSchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, enum: ['admin', 'member', 'guest'], required: true },
    tokenHash: { type: String, required: true, unique: true, select: false },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.tokenHash;
        return ret;
      },
    },
  },
);

inviteSchema.index({ workspace: 1, email: 1 });

/** Filter for invites that can still be accepted. */
inviteSchema.statics.pendingFilter = function pendingFilter() {
  return { acceptedAt: null, revokedAt: null, expiresAt: { $gt: new Date() } };
};

export const Invite = mongoose.models.Invite || mongoose.model('Invite', inviteSchema);
