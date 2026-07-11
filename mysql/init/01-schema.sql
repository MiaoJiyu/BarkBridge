-- ============================================================
-- BarkBridge 数据库初始化脚本
-- 创建全部表结构并写入内置用户组（待审核 / 普通用户 / 系统管理员）
-- 管理账号由后端 bootstrap 服务在首次启动时创建（需 bcrypt 哈希）
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- -------------------- 用户组 --------------------
DROP TABLE IF EXISTS `user_groups`;
CREATE TABLE `user_groups` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL,
  `rps` INT NOT NULL DEFAULT -1 COMMENT '每秒请求数，-1 不限',
  `rpm` INT NOT NULL DEFAULT -1 COMMENT '每分钟',
  `rph` INT NOT NULL DEFAULT -1 COMMENT '每小时',
  `rpd` INT NOT NULL DEFAULT -1 COMMENT '每天',
  `is_system` TINYINT NOT NULL DEFAULT 0 COMMENT '是否内置组',
  `default_effect` VARCHAR(10) NOT NULL DEFAULT 'allow' COMMENT '默认策略：allow 放行 / deny 拒绝',
  `permissions` TEXT COMMENT '权限映射 JSON：code -> allow|deny，未列出按 default_effect 处理',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户组';

INSERT IGNORE INTO `user_groups` (`id`, `name`, `rps`, `rpm`, `rph`, `rpd`, `is_system`, `default_effect`, `permissions`) VALUES
  (1, '待审核', -1, -1, -1, -1, 1, 'deny', '{"api:profile:edit":"allow","page:profile":"allow"}'),
  (2, '普通用户', 5, 30, 100, 300, 1, 'allow', '{}'),
  (3, '系统管理员', 10, -1, -1, -1, 1, 'allow', '{}');

-- -------------------- 用户账户 --------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `nickname` VARCHAR(50) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `group_id` INT NOT NULL DEFAULT 1,
  `status` TINYINT NOT NULL DEFAULT 0 COMMENT '0-待审核 1-正常 2-紧急安全模式 3-封禁(username)',
  `security_version` INT NOT NULL DEFAULT 0 COMMENT '安全版本号：每次强制登出/封禁/紧急模式/改密时自增，使所有已签发令牌失效',
  `reject_push` TINYINT NOT NULL DEFAULT 0 COMMENT '0-允许推送 1-拒绝推送',
  `is_virtual` TINYINT NOT NULL DEFAULT 0 COMMENT '0-普通 1-虚拟(不可登录)',
  `note` VARCHAR(255) DEFAULT NULL COMMENT '备注（管理员用）',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_username` (`username`),
  KEY `idx_group` (`group_id`),
  KEY `idx_status` (`status`),
  CONSTRAINT `fk_users_group` FOREIGN KEY (`group_id`) REFERENCES `user_groups` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户账户';

-- -------------------- 推送服务器配置 --------------------
DROP TABLE IF EXISTS `push_servers`;
CREATE TABLE `push_servers` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `base_url` VARCHAR(255) NOT NULL COMMENT '根地址，如 https://api.day.app',
  `push_key` VARCHAR(255) NOT NULL COMMENT '设备 key（AES 加密存储）',
  `is_default` TINYINT NOT NULL DEFAULT 0 COMMENT '是否默认服务器',
  `verified` TINYINT NOT NULL DEFAULT 0 COMMENT '0-未验证 1-已验证可用',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  CONSTRAINT `fk_pushservers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户推送服务器配置';

-- -------------------- 好友关系 --------------------
DROP TABLE IF EXISTS `friends`;
CREATE TABLE `friends` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `friend_id` BIGINT NOT NULL,
  `remark` VARCHAR(100) DEFAULT NULL COMMENT '备注',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_user_friend` (`user_id`, `friend_id`),
  KEY `idx_friend` (`friend_id`),
  CONSTRAINT `fk_friends_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_friends_friend` FOREIGN KEY (`friend_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='好友关系';

-- -------------------- 好友申请 --------------------
DROP TABLE IF EXISTS `friend_requests`;
CREATE TABLE `friend_requests` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `from_user_id` BIGINT NOT NULL,
  `to_user_id` BIGINT NOT NULL,
  `message` VARCHAR(255) DEFAULT NULL COMMENT '验证信息',
  `notify_on_accept` TINYINT NOT NULL DEFAULT 0 COMMENT '通过后是否通知申请人',
  `status` TINYINT NOT NULL DEFAULT 0 COMMENT '0-待处理 1-通过 2-拒绝',
  `handled_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_to` (`to_user_id`),
  KEY `idx_from` (`from_user_id`),
  CONSTRAINT `fk_fr_from` FOREIGN KEY (`from_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fr_to` FOREIGN KEY (`to_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='好友申请记录';

-- -------------------- 推送历史 --------------------
DROP TABLE IF EXISTS `push_history`;
CREATE TABLE `push_history` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `sender_id` BIGINT NOT NULL,
  `receiver_id` BIGINT NOT NULL,
  `server_id` BIGINT DEFAULT NULL,
  `title` VARCHAR(255) DEFAULT NULL,
  `subtitle` VARCHAR(255) DEFAULT NULL,
  `body` TEXT,
  `markdown` TEXT,
  `content_type` VARCHAR(10) DEFAULT 'txt' COMMENT 'txt / markdown',
  `advanced_params` JSON DEFAULT NULL COMMENT '高级参数完整保存',
  `response_code` INT DEFAULT NULL COMMENT 'Bark 服务器返回状态码',
  `response_body` TEXT,
  `error_message` VARCHAR(500) DEFAULT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'failed' COMMENT 'success / failed / rejected / security_blocked',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sender` (`sender_id`, `created_at`),
  KEY `idx_receiver` (`receiver_id`),
  KEY `idx_status` (`status`),
  CONSTRAINT `fk_ph_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ph_receiver` FOREIGN KEY (`receiver_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='推送历史';

-- -------------------- 封禁记录 --------------------
DROP TABLE IF EXISTS `bans`;
CREATE TABLE `bans` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `type` VARCHAR(20) NOT NULL COMMENT 'ip / username',
  `target` VARCHAR(50) NOT NULL COMMENT 'IP 地址或用户名',
  `reason` VARCHAR(255) DEFAULT NULL,
  `operator_id` BIGINT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME DEFAULT NULL COMMENT '为空则为永久',
  PRIMARY KEY (`id`),
  KEY `idx_type_target` (`type`, `target`),
  CONSTRAINT `fk_bans_operator` FOREIGN KEY (`operator_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='封禁记录（IP/用户名）';

-- -------------------- 操作审计日志 --------------------
DROP TABLE IF EXISTS `audit_logs`;
CREATE TABLE `audit_logs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT DEFAULT NULL COMMENT '操作涉及用户',
  `action` VARCHAR(50) NOT NULL COMMENT '动作类型',
  `detail` TEXT,
  `ip` VARCHAR(45) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_action` (`action`),
  CONSTRAINT `fk_audit_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='操作审计日志';

-- -------------------- API 访问日志 --------------------
DROP TABLE IF EXISTS `api_logs`;
CREATE TABLE `api_logs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT DEFAULT NULL COMMENT '操作用户，匿名则为空',
  `method` VARCHAR(10) NOT NULL COMMENT 'HTTP 方法',
  `path` VARCHAR(255) NOT NULL COMMENT '请求路径（不含 query）',
  `status` INT NOT NULL COMMENT '响应状态码',
  `latency_ms` INT NOT NULL COMMENT '耗时（毫秒）',
  `ip` VARCHAR(45) DEFAULT NULL COMMENT '客户端 IP',
  `user_agent` TEXT,
  `action` VARCHAR(50) DEFAULT NULL COMMENT '语义标签，如 POST /api/v1/push',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_status` (`status`),
  KEY `idx_created` (`created_at`),
  CONSTRAINT `fk_apilog_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='API 访问日志';

SET FOREIGN_KEY_CHECKS = 1;
