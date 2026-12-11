-- Banco do painel de login da ADT.
-- Rode no phpMyAdmin (aba SQL) ou: mysql -u root < schema.sql

CREATE DATABASE IF NOT EXISTS painel_login
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE painel_login;

CREATE TABLE IF NOT EXISTS usuarios (
    id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    username   VARCHAR(32)  NOT NULL,
    password   VARCHAR(255) NOT NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_usuarios_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Se a tabela já existia (versão 2024) sem índice único, rode também:
-- ALTER TABLE usuarios ADD UNIQUE KEY uq_usuarios_username (username);
-- ALTER TABLE usuarios MODIFY password VARCHAR(255) NOT NULL;

-- Sites criados no editor
CREATE TABLE IF NOT EXISTS sites (
    id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    username   VARCHAR(32)  NOT NULL,
    slug       VARCHAR(80)  NOT NULL,
    template   VARCHAR(20)  NOT NULL,
    title      VARCHAR(120) NOT NULL,
    data       MEDIUMTEXT   NOT NULL,
    published  TINYINT(1)   NOT NULL DEFAULT 0,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_sites_slug (slug),
    KEY idx_sites_user (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
