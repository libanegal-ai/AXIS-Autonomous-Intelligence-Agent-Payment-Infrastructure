-- Reserve one verified signed transaction hash before submitting to Horizon.
ALTER TYPE "PaymentAuthorizationStatus" ADD VALUE IF NOT EXISTS 'EXECUTING' AFTER 'AUTHORIZED';
