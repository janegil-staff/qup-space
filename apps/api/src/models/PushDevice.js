// apps/api/src/models/PushDevice.js
import mongoose from 'mongoose';

/** An Expo push token for one of a user's devices. */
const pushDeviceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    token: { type: String, required: true, unique: true },
    platform: { type: String, enum: ['ios', 'android', 'web'], default: 'ios' },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const PushDevice =
  mongoose.models.PushDevice || mongoose.model('PushDevice', pushDeviceSchema);
