-- Store the highest accepted TOTP time-step to prevent replay across API instances.
ALTER TABLE "MfaCredential" ADD COLUMN "lastTotpStep" BIGINT;
