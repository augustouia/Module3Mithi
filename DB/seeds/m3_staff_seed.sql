-- M3 Staff Seed Data
-- Run in: ecommerce database (after 03_m3_staff.sql, m3_warehouses_seed.sql)
-- Password for all: Mithi@2026 (argon2id hashed)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

INSERT INTO `m3_staff` (`id`, `email`, `name`, `role`, `shift`, `warehouse_id`, `password_hash`) VALUES
('wh-maricel', 'maricel@mithi.ph', 'Maricel Dizon', 'WAREHOUSE_PERSONNEL', 'Morning shift · 6AM–2PM', 1, '$argon2id$v=19$m=19456,t=2,p=1$ad3ce7668408762490b70ac526efa26a$a15a0d675e7ca30c26a52bb81f5bb0b92a06bf96f8632992b89118fb9f70aa5a76e98742fd4f08329732b5a3c93e524c98944de5fd2a75e1fb92ed5a2d5d18f6'),
('wh-aileen', 'aileen@mithi.ph', 'Aileen Cruz', 'WAREHOUSE_PERSONNEL', 'Mid shift · 10AM–6PM', 3, '$argon2id$v=19$m=19456,t=2,p=1$f8b6a1b9e729595479e3a04d728efe6e$d3718cb80c5b24547a73bcd1aa41bcf9f6f77bbb0edbb81ba9b80740155b56a2d2856e71b97ae69e7e23b793aeaf142651743b52d18dfc5fcf0f60b0f70423b3'),
('inv-jomar', 'jomar@mithi.ph', 'Jomar Santos', 'INVENTORY_STAFF', 'Office · 8AM–5PM', NULL, '$argon2id$v=19$m=19456,t=2,p=1$b9843a4f1848e13555e3a95d6eb8e75e$07bd995070d1081437e32bc73e7122d4215fbe2e5affe37e51ce94daab7b97571e15683d1482fe8e26b6e771d60fbcb9277cf9e007152826f460920ece8098c2'),
('inv-ana', 'ana@mithi.ph', 'Ana Reyes', 'INVENTORY_STAFF', 'Office · 9AM–6PM', NULL, '$argon2id$v=19$m=19456,t=2,p=1$52aeafead5381a1469139bac956b11ba$3eab8599c98278ea41cd8af19de5d9c9d3e451865330557cd1c9122c25a2176fe58e7a3b31760778392813fb4c1843348dc0a696233b51ed08e72cc370174064');

SET FOREIGN_KEY_CHECKS = 1;