import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module.js';
import { AccountRecoveryController } from './controllers/account-recovery.controller.js';
import { AuthController } from './controllers/auth.controller.js';
import { MfaController } from './controllers/mfa.controller.js';
import { TokensController } from './controllers/tokens.controller.js';
import { AuthPasswordResetHandler } from './handlers/password-reset.handler.js';
import { JwtAuthProvider } from './providers/jwt-auth.provider.js';
import { SessionAuthProvider } from './providers/session-auth.provider.js';
import { AuthEmailToken, AuthEmailTokenSchema } from './schemas/email-token.schema.js';
import { AuthPhoneOtp, AuthPhoneOtpSchema } from './schemas/phone-otp.schema.js';
import { MfaAuthenticator, MfaAuthenticatorSchema } from './schemas/mfa-authenticator.schema.js';
import { MfaFailure, MfaFailureSchema } from './schemas/mfa-failure.schema.js';
import { MfaRecoveryCode, MfaRecoveryCodeSchema } from './schemas/mfa-recovery-code.schema.js';
import { AuthRefreshToken, AuthRefreshTokenSchema } from './schemas/refresh-token.schema.js';
import { RevokedTokenFamily, RevokedTokenFamilySchema } from './schemas/revoked-token-family.schema.js';
import { AuthSession, AuthSessionSchema } from './schemas/session.schema.js';
import { CredentialsService } from './services/credentials.service.js';
import { PhoneOtpService } from './services/phone-otp.service.js';
import { MongooseAuthenticationStore } from './stores/mongoose-authentication.store.js';

@Module({
  imports: [
    UsersModule,
    MongooseModule.forFeature([
      { name: AuthSession.name, schema: AuthSessionSchema },
      { name: AuthRefreshToken.name, schema: AuthRefreshTokenSchema },
      { name: RevokedTokenFamily.name, schema: RevokedTokenFamilySchema },
      { name: MfaAuthenticator.name, schema: MfaAuthenticatorSchema },
      { name: MfaRecoveryCode.name, schema: MfaRecoveryCodeSchema },
      { name: MfaFailure.name, schema: MfaFailureSchema },
      { name: AuthEmailToken.name, schema: AuthEmailTokenSchema },
      { name: AuthPhoneOtp.name, schema: AuthPhoneOtpSchema },
    ]),
  ],
  controllers: [
    AuthController,
    TokensController,
    MfaController,
    AccountRecoveryController,
  ],
  providers: [
    MongooseAuthenticationStore,
    SessionAuthProvider,
    JwtAuthProvider,
    AuthPasswordResetHandler,
    CredentialsService,
    PhoneOtpService,
  ],
})
export class AuthModule {}
