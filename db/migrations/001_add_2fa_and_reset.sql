-- Migration: add 2FA email challenge + password reset columns to existing users table.
-- Idempotent — safe to run multiple times.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS tfa_code_hash    VARCHAR(255) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS tfa_expires      DATETIME     DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS tfa_attempts     TINYINT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reset_token_hash VARCHAR(255) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS reset_expires    DATETIME     DEFAULT NULL;
