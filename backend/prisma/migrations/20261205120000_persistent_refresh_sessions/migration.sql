-- Add persistent, revocable refresh sessions without replacing existing data.
ALTER TABLE `User`
    ADD COLUMN `isDisabled` BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE `AuthSession`
    ADD COLUMN `refreshTokenHash` CHAR(64) NULL,
    ADD COLUMN `absoluteExpiresAt` DATETIME(3) NULL,
    ADD COLUMN `lastUsedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `revokedAt` DATETIME(3) NULL;

CREATE UNIQUE INDEX `AuthSession_refreshTokenHash_key` ON `AuthSession`(`refreshTokenHash`);

CREATE INDEX `AuthSession_userId_revokedAt_expiresAt_idx` ON `AuthSession`(`userId`, `revokedAt`, `expiresAt`);
DROP INDEX `AuthSession_userId_expiresAt_idx` ON `AuthSession`;

CREATE INDEX `AuthSession_expiresAt_absoluteExpiresAt_idx` ON `AuthSession`(`expiresAt`, `absoluteExpiresAt`);
DROP INDEX `AuthSession_expiresAt_idx` ON `AuthSession`;
