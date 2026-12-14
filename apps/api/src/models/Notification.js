// apps/api/src/models/Notification.js
import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

/** An in-app notification (the inbox). Push notifications are sent alongside. */
const notificationSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true },
    workspace: { type: ObjectId, ref: 'Workspace', required: true },
    actor: { type: ObjectId, ref: 'User', default: null },
    type: {
      type: String,
      enum: ['assigned', 'statusChanged', 'comments', 'mentions', 'dueToday'],
      required: true,
    },
    title: { type: String, required: true },
    body: { type: String, default: '' },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
    readAt: { type: Date, default: null },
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

notificationSchema.index({ user: 1, workspace: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1 });
// Keep the inbox small: notifications disappear after 90 days.
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const Notification =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
