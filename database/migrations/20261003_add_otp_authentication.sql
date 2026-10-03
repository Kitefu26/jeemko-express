BEGIN;

ALTER TABLE users
    ALTER COLUMN password_hash DROP NOT NULL;

ALTER TABLE users
    ADD COLUMN phone_verified_at TIMESTAMPTZ;

CREATE TABLE auth_otp_challenges (
    id UUID PRIMARY KEY,
    phone VARCHAR(30) NOT NULL,
    code_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    resend_available_at TIMESTAMPTZ NOT NULL,
    attempt_count INTEGER NOT NULL DEFAULT 0,
    consumed_at TIMESTAMPTZ,
    invalidated_at TIMESTAMPTZ,
    requested_ip_hash VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_auth_otp_attempt_count
        CHECK (attempt_count >= 0 AND attempt_count <= 5)
);

CREATE INDEX idx_auth_otp_challenges_phone_created_at
    ON auth_otp_challenges(phone, created_at);

CREATE INDEX idx_auth_otp_challenges_expires_at
    ON auth_otp_challenges(expires_at);

CREATE INDEX idx_auth_otp_challenges_ip_created_at
    ON auth_otp_challenges(requested_ip_hash, created_at);

COMMIT;
