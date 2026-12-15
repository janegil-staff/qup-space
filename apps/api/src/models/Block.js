// apps/api/src/models/Block.js
import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

/** `blocker` no longer sees comments from `blocked`, or gets notified about them. */
const schema = new mongoose.Schema(
  {
    blocker: { type: ObjectId, ref: 'User', required: true },
    blocked: { type: ObjectId, ref: 'User', required: true, index: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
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

schema.index({ blocker: 1, blocked: 1 }, { unique: true });

export const Block = mongoose.models.Block || mongoose.model('Block', schema);
