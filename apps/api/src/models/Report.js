// apps/api/src/models/Report.js
import { REPORT_REASONS, REPORT_TARGETS } from '@qup-space/shared';
import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

/** A report of a comment or a person. Emailed to REPORTS_EMAIL when created. */
const schema = new mongoose.Schema(
  {
    reporter: { type: ObjectId, ref: 'User', required: true },
    workspace: { type: ObjectId, ref: 'Workspace', required: true },
    targetType: { type: String, enum: REPORT_TARGETS, required: true },
    targetId: { type: ObjectId, required: true },
    /** The person behind the reported content. */
    targetUser: { type: ObjectId, ref: 'User', default: null },
    reason: { type: String, enum: Object.keys(REPORT_REASONS), required: true },
    details: { type: String, default: '', maxlength: 1000 },
    /** The reported text when it was reported, in case it is later edited or deleted. */
    snapshot: { type: String, default: null },
    status: { type: String, enum: ['open', 'resolved'], default: 'open', index: true },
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

schema.index({ reporter: 1, createdAt: -1 });

export const Report = mongoose.models.Report || mongoose.model('Report', schema);
