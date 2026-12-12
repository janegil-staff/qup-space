// apps/api/src/models/User.js
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const BCRYPT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    avatarUrl: { type: String, default: null },

    emailVerifiedAt: { type: Date, default: null },
    emailVerificationTokenHash: { type: String, select: false, index: true, sparse: true },
    emailVerificationExpires: { type: Date, select: false },

    passwordResetTokenHash: { type: String, select: false, index: true, sparse: true },
    passwordResetExpires: { type: Date, select: false },
    passwordChangedAt: { type: Date, select: false },

    lastLoginAt: { type: Date, default: null },

    /** Which push notifications the user wants (all on by default). */
    notificationSettings: {
      assigned: { type: Boolean, default: true },
      statusChanged: { type: Boolean, default: true },
      dueToday: { type: Boolean, default: true },
      comments: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.passwordHash;
        delete ret.emailVerificationTokenHash;
        delete ret.emailVerificationExpires;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpires;
        delete ret.passwordChangedAt;
        ret.emailVerified = Boolean(ret.emailVerifiedAt);
        return ret;
      },
    },
  },
);

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  this.passwordChangedAt = new Date();
};

userSchema.methods.checkPassword = function checkPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

// Used to keep login timing the same when the email doesn't exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);
userSchema.statics.fakePasswordCheck = function fakePasswordCheck(password) {
  return bcrypt.compare(password, DUMMY_HASH);
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
