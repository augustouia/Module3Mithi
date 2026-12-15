-- M3 Reservations Seed Data (9 reservations)
-- Run in: ecommerce database (after 07_m3_reservations.sql, m3_inventory_seed.sql, m3_warehouses_seed.sql)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

INSERT INTO `m3_reservations` (`id`, `reference`, `reference_type`, `product_id`, `warehouse_id`, `requested`, `reserved`, `status`, `created_at`, `expires_at`) VALUES
(33, 'RSV-20261207-0033', 'CART', 9, 2, 1, 0, 'EXPIRED', '2026-12-07 18:22:00.000', '2026-12-07 18:52:00.000'),
(34, 'RSV-20261208-0034', 'CART', 10, 2, 2, 2, 'COMMITTED', '2026-12-08 10:15:00.000', '2026-12-08 10:45:00.000'),
(35, 'RSV-20261208-0035', 'ORDER', 3, 1, 4, 4, 'ACTIVE', '2026-12-08 13:00:00.000', '2026-12-09 13:00:00.000'),
(36, 'RSV-20261208-0036', 'QUOTE', 2, 1, 6, 6, 'ACTIVE', '2026-12-08 15:40:00.000', '2026-12-11 15:40:00.000'),
(37, 'RSV-20261208-0037', 'ORDER', 5, 2, 12, 12, 'ACTIVE', '2026-12-08 19:05:00.000', '2026-12-09 19:05:00.000'),
(38, 'RSV-20261209-0038', 'CART', 1, 1, 6, 6, 'ACTIVE', '2026-12-09 08:12:00.000', '2026-12-09 12:42:00.000'),
(39, 'RSV-20261209-0039', 'ORDER', 7, 3, 24, 18, 'PARTIAL', '2026-12-09 08:50:00.000', '2026-12-09 20:50:00.000'),
(40, 'RSV-20261209-0040', 'ORDER', 8, 3, 40, 40, 'ACTIVE', '2026-12-09 09:30:00.000', '2026-12-10 09:30:00.000'),
(41, 'RSV-20261209-0041', 'CART', 2, 1, 3, 3, 'ACTIVE', '2026-12-09 10:58:00.000', '2026-12-09 12:28:00.000');

SET FOREIGN_KEY_CHECKS = 1;