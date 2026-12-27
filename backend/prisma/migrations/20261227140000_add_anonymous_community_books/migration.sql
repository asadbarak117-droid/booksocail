ALTER TABLE `Book`
    MODIFY COLUMN `rightsStatus`
        ENUM(
            'PENDING_REVIEW',
            'AUTHORIZED',
            'PUBLIC_DOMAIN',
            'LICENSED',
            'REMOVED',
            'COMMUNITY_SHARED'
        ) NOT NULL DEFAULT 'PENDING_REVIEW',
    MODIFY COLUMN `ownerId` VARCHAR(30) NULL,
    ADD COLUMN `anonymousOwnerTokenHash` CHAR(64) NULL,
    ADD UNIQUE INDEX `Book_anonymousOwnerTokenHash_key` (`anonymousOwnerTokenHash`);