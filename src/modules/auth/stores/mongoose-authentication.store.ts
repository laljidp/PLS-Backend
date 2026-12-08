import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  AuthenticationStorage,
  type EmailTokenPurpose,
  type EmailTokenRecord,
  type EmailTokenStore,
  type MfaStore,
  type RefreshTokenRecord,
  type RefreshTokenStore,
  type SessionRecord,
  type SessionStore,
  type TotpRecord,
} from '@nestjs/authentication';
import type { Model } from 'mongoose';
import { AuthEmailToken, type AuthEmailTokenDocument } from '../schemas/email-token.schema.js';
import { MfaAuthenticator, type MfaAuthenticatorDocument } from '../schemas/mfa-authenticator.schema.js';
import { MfaFailure, type MfaFailureDocument } from '../schemas/mfa-failure.schema.js';
import { MfaRecoveryCode, type MfaRecoveryCodeDocument } from '../schemas/mfa-recovery-code.schema.js';
import { AuthRefreshToken, type AuthRefreshTokenDocument } from '../schemas/refresh-token.schema.js';
import { RevokedTokenFamily, type RevokedTokenFamilyDocument } from '../schemas/revoked-token-family.schema.js';
import { AuthSession, type AuthSessionDocument } from '../schemas/session.schema.js';

const REVOKED_FAMILY_TTL_MS = 90 * 24 * 60 * 60 * 1000;

@Injectable()
export class MongooseAuthenticationStore
  implements SessionStore, RefreshTokenStore, MfaStore, EmailTokenStore
{
  protected readonly maxPending = 100_000;

  constructor(
    @InjectModel(AuthSession.name)
    private readonly sessionModel: Model<AuthSessionDocument>,
    @InjectModel(AuthRefreshToken.name)
    private readonly refreshTokenModel: Model<AuthRefreshTokenDocument>,
    @InjectModel(RevokedTokenFamily.name)
    private readonly revokedFamilyModel: Model<RevokedTokenFamilyDocument>,
    @InjectModel(MfaAuthenticator.name)
    private readonly totpModel: Model<MfaAuthenticatorDocument>,
    @InjectModel(MfaRecoveryCode.name)
    private readonly recoveryCodeModel: Model<MfaRecoveryCodeDocument>,
    @InjectModel(MfaFailure.name)
    private readonly mfaFailureModel: Model<MfaFailureDocument>,
    @InjectModel(AuthEmailToken.name)
    private readonly emailTokenModel: Model<AuthEmailTokenDocument>,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({
      sessions: this,
      refreshTokens: this,
      mfa: this,
      emailTokens: this,
    });
  }

  // ---------------------------------------------------------------------------
  // SessionStore
  // ---------------------------------------------------------------------------

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const doc = await this.sessionModel.findOne({ id }).lean().exec();
    return doc ? toSessionRecord(doc) : undefined;
  }

  async createSession(record: SessionRecord): Promise<void> {
    await this.sessionModel.create(record);
    await this.sessionModel.deleteMany({ expiresAt: { $lte: record.createdAt } }).exec();
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.sessionModel
      .updateOne(
        { id, lastActiveAt: { $lt: lastActiveAt } },
        { $set: { lastActiveAt } },
      )
      .exec();
  }

  async deleteSession(id: string): Promise<boolean> {
    const res = await this.sessionModel.deleteOne({ id }).exec();
    return res.deletedCount > 0;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const docs = await this.sessionModel.find({ userId }).lean().exec();
    return docs.map(toSessionRecord);
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.sessionModel.deleteMany({ userId }).exec();
  }

  // ---------------------------------------------------------------------------
  // RefreshTokenStore
  // ---------------------------------------------------------------------------

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const doc = await this.refreshTokenModel.findOne({ id }).lean().exec();
    return doc ? toRefreshTokenRecord(doc) : undefined;
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.refreshTokenModel.create({ ...record, revoked: false });
    await this.refreshTokenModel
      .deleteMany({ familyExpiresAt: { $lte: record.createdAt } })
      .exec();
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const res = await this.refreshTokenModel
      .updateOne(
        { id, $or: [{ usedAt: { $exists: false } }, { usedAt: null }] },
        { $set: { usedAt: at } },
      )
      .exec();
    return res.modifiedCount === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    const now = new Date();
    await this.revokedFamilyModel
      .updateOne(
        { familyId },
        {
          $setOnInsert: {
            familyId,
            revokedAt: now,
            expiresAt: new Date(now.getTime() + REVOKED_FAMILY_TTL_MS),
          },
        },
        { upsert: true },
      )
      .exec();
    await this.refreshTokenModel
      .updateMany({ familyId }, { $set: { revoked: true } })
      .exec();
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const [revokedFamily, revokedToken] = await Promise.all([
      this.revokedFamilyModel.exists({ familyId }),
      this.refreshTokenModel.exists({ familyId, revoked: true }),
    ]);
    return Boolean(revokedFamily || revokedToken);
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    const familyIds = await this.refreshTokenModel
      .distinct('familyId', { userId })
      .exec();

    const now = new Date();
    const expiresAt = new Date(now.getTime() + REVOKED_FAMILY_TTL_MS);

    if (familyIds.length > 0) {
      await this.revokedFamilyModel.bulkWrite(
        familyIds.map((familyId) => ({
          updateOne: {
            filter: { familyId },
            update: {
              $setOnInsert: { familyId, revokedAt: now, expiresAt },
            },
            upsert: true,
          },
        })),
      );
    }

    await this.refreshTokenModel
      .updateMany({ userId }, { $set: { revoked: true } })
      .exec();
  }

  // ---------------------------------------------------------------------------
  // MfaStore
  // ---------------------------------------------------------------------------

  async getTotp(userId: string): Promise<TotpRecord | undefined> {
    const doc = await this.totpModel.findOne({ userId }).lean().exec();
    if (!doc) {
      return undefined;
    }
    const result: TotpRecord = {
      secret: doc.secret,
      confirmed: doc.confirmed,
    };
    if (doc.pendingSecret !== undefined && doc.pendingSecret !== null) {
      result.pendingSecret = doc.pendingSecret;
    }
    if (doc.lastUsedStep !== undefined && doc.lastUsedStep !== null) {
      result.lastUsedStep = doc.lastUsedStep;
    }
    return result;
  }

  async saveTotp(userId: string, record: TotpRecord | null): Promise<void> {
    if (!record) {
      await this.totpModel.deleteOne({ userId }).exec();
      return;
    }

    const setStage: Record<string, unknown> = {
      userId,
      secret: record.secret,
      confirmed: record.confirmed,
    };
    if (record.pendingSecret !== undefined) {
      setStage.pendingSecret = record.pendingSecret;
    }
    if (record.lastUsedStep !== undefined) {
      setStage.lastUsedStep = {
        $max: [{ $ifNull: ['$lastUsedStep', -1] }, record.lastUsedStep],
      };
    }

    const pipeline: Record<string, unknown>[] = [{ $set: setStage }];
    if (record.pendingSecret === undefined) {
      pipeline.push({ $unset: ['pendingSecret'] });
    }

    await this.totpModel.updateOne({ userId }, pipeline, { upsert: true }).exec();
  }

  async claimTotpStep(userId: string, step: number): Promise<boolean> {
    const res = await this.totpModel
      .updateOne(
        {
          userId,
          $or: [
            { lastUsedStep: { $exists: false } },
            { lastUsedStep: null },
            { lastUsedStep: { $lt: step } },
          ],
        },
        { $set: { lastUsedStep: step } },
      )
      .exec();
    return res.modifiedCount === 1;
  }

  async saveRecoveryCodes(userId: string, hashes: string[]): Promise<void> {
    await this.recoveryCodeModel.deleteMany({ userId }).exec();
    const unique = [...new Set(hashes)];
    if (unique.length > 0) {
      await this.recoveryCodeModel.insertMany(
        unique.map((codeHash) => ({ userId, codeHash })),
      );
    }
  }

  async consumeRecoveryCode(userId: string, hash: string): Promise<boolean> {
    const res = await this.recoveryCodeModel
      .deleteOne({ userId, codeHash: hash })
      .exec();
    return res.deletedCount === 1;
  }

  async countRecoveryCodes(userId: string): Promise<number> {
    return this.recoveryCodeModel.countDocuments({ userId }).exec();
  }

  async recordMfaFailure(userId: string, windowMs: number, now: number): Promise<number> {
    await this.mfaFailureModel.create({ userId, failedAt: new Date(now) });
    const count = await this.countMfaFailures(userId, windowMs, now);
    await this.mfaFailureModel
      .deleteMany({ userId, failedAt: { $lte: new Date(now - windowMs) } })
      .exec();
    return count;
  }

  async countMfaFailures(userId: string, windowMs: number, now: number): Promise<number> {
    return this.mfaFailureModel
      .countDocuments({
        userId,
        failedAt: { $gt: new Date(now - windowMs) },
      })
      .exec();
  }

  async clearMfaFailures(userId: string): Promise<void> {
    await this.mfaFailureModel.deleteMany({ userId }).exec();
  }

  // ---------------------------------------------------------------------------
  // EmailTokenStore
  // ---------------------------------------------------------------------------

  async saveEmailToken(record: EmailTokenRecord): Promise<void> {
    await this.emailTokenModel.create(record);
    await this.emailTokenModel
      .deleteMany({ expiresAt: { $lte: record.createdAt } })
      .exec();

    const overflow = await this.emailTokenModel
      .find({}, { _id: 1 })
      .sort({ expiresAt: -1 })
      .skip(this.maxPending)
      .limit(1000)
      .lean()
      .exec();

    if (overflow.length > 0) {
      await this.emailTokenModel
        .deleteMany({ _id: { $in: overflow.map((d) => d._id) } })
        .exec();
    }
  }

  async consumeEmailToken(
    id: string,
    purpose: EmailTokenPurpose,
  ): Promise<EmailTokenRecord | undefined> {
    const doc = await this.emailTokenModel
      .findOneAndDelete({ id, purpose })
      .lean()
      .exec();
    return doc ? toEmailTokenRecord(doc) : undefined;
  }

  async deleteUserEmailTokens(
    userId: string,
    purpose: EmailTokenPurpose,
  ): Promise<void> {
    await this.emailTokenModel.deleteMany({ userId, purpose }).exec();
  }
}

function toSessionRecord(doc: AuthSession): SessionRecord {
  const record: SessionRecord = {
    id: doc.id,
    userId: doc.userId,
    createdAt: doc.createdAt,
    expiresAt: doc.expiresAt,
    lastActiveAt: doc.lastActiveAt,
  };
  if (doc.mfa !== undefined && doc.mfa !== null) {
    record.mfa = doc.mfa;
  }
  if (doc.metadata !== undefined && doc.metadata !== null) {
    record.metadata = doc.metadata;
  }
  return record;
}

function toRefreshTokenRecord(doc: AuthRefreshToken): RefreshTokenRecord {
  const record: RefreshTokenRecord = {
    id: doc.id,
    familyId: doc.familyId,
    userId: doc.userId,
    createdAt: doc.createdAt,
    expiresAt: doc.expiresAt,
    familyExpiresAt: doc.familyExpiresAt,
  };
  if (doc.usedAt !== undefined && doc.usedAt !== null) {
    record.usedAt = doc.usedAt;
  }
  if (doc.claims !== undefined && doc.claims !== null) {
    record.claims = doc.claims;
  }
  return record;
}

function toEmailTokenRecord(doc: AuthEmailToken): EmailTokenRecord {
  const record: EmailTokenRecord = {
    id: doc.id,
    purpose: doc.purpose,
    userId: doc.userId,
    email: doc.email,
    createdAt: doc.createdAt,
    expiresAt: doc.expiresAt,
  };
  if (doc.fingerprint !== undefined && doc.fingerprint !== null) {
    record.fingerprint = doc.fingerprint;
  }
  return record;
}
