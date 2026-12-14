// apps/api/src/models/User.js
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { isDemoUser } from '../services/demo.js';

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

    /** A new address waiting for confirmation from that inbox. */
    pendingEmail: { type: String, default: null, lowercase: true, trim: true },
    emailChangeTokenHash: { type: String, select: false, index: true, sparse: true },
    emailChangeExpires: { type: Date, select: false },

    /**
     * Access tokens issued before this moment are rejected. Set on "log out everywhere",
     * password changes and account deletion, so open sessions end within seconds.
     */
    tokensValidAfter: { type: Date, default: null },

    /** Set when the account is deleted. The document stays as an anonymous "Deleted user". */
    deletedAt: { type: Date, default: null },

    /** Which push notifications the user wants (all on by default). */
    notificationSettings: {
      assigned: { type: Boolean, default: true },
      statusChanged: { type: Boolean, default: true },
      dueToday: { type: Boolean, default: true },
      comments: { type: Boolean, default: true },
      mentions: { type: Boolean, default: true },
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
        delete ret.emailChangeTokenHash;
        delete ret.emailChangeExpires;
        delete ret.tokensValidAfter;
        ret.emailVerified = Boolean(ret.emailVerifiedAt);
        // The shared public demo account: the apps show a banner and hide account changes.
        if (isDemoUser(ret)) ret.demo = true;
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

/** Whether an access token issued at `issuedAtMs` may still be used. */
userSchema.methods.acceptsTokenIssuedAt = function acceptsTokenIssuedAt(issuedAtMs) {
  if (this.deletedAt) return false;
  return !this.tokensValidAfter || issuedAtMs >= this.tokensValidAfter.getTime();
};

/** End every session: refresh tokens are revoked separately, this stops access tokens. */
userSchema.methods.invalidateAccessTokens = function invalidateAccessTokens() {
  // JWT `iat` has whole seconds, so round down: a token issued right after this still works.
  this.tokensValidAfter = new Date(Math.floor(Date.now() / 1000) * 1000);
};

// Used to keep login timing the same when the email doesn't exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);
userSchema.statics.fakePasswordCheck = function fakePasswordCheck(password) {
  return bcrypt.compare(password, DUMMY_HASH);
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
