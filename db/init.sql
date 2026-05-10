-- Password Manager — schema initial MariaDB

CREATE TABLE IF NOT EXISTS users (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    email               VARCHAR(255) NOT NULL UNIQUE,
    password            VARCHAR(255) NOT NULL,
    -- 2FA email challenge
    tfa_code_hash       VARCHAR(255) DEFAULT NULL,
    tfa_expires         DATETIME DEFAULT NULL,
    tfa_attempts        TINYINT UNSIGNED NOT NULL DEFAULT 0,
    -- Password reset
    reset_token_hash    VARCHAR(255) DEFAULT NULL,
    reset_expires       DATETIME DEFAULT NULL,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vault_entries (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    user_id             INT NOT NULL,
    site_name           VARCHAR(255) NOT NULL,
    site_url            VARCHAR(500),
    username            VARCHAR(255),
    encrypted_password  TEXT NOT NULL,
    iv                  VARCHAR(100) NOT NULL,
    auth_tag            VARCHAR(100) NOT NULL,
    notes               TEXT,
    category            VARCHAR(100) DEFAULT 'général',
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_vault_user_id (user_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
