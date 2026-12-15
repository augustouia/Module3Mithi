-- M3 Movements Seed Data (12 movements)
-- Run in: ecommerce database (after 06_m3_movements.sql, m3_inventory_seed.sql, m3_warehouses_seed.sql)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

INSERT INTO `m3_movements` (`id`, `reference`, `type`, `reference_type`, `reference_number`, `product_id`, `warehouse_id`, `from_bin`, `to_bin`, `qty_before`, `qty_delta`, `qty_after`, `performed_by`, `role`, `created_at`, `notes`) VALUES
(5, 'MOV-20261205-00005', 'QUARANTINE_MOVE', 'MANUAL', NULL, 5, 2, 'B-02-02-01', 'D-04-03-01', 80, 0, 80, 'Jomar Santos', 'WAREHOUSE_PERSONNEL', '2026-12-05 13:44:00.000', '2 units with cracked water tanks'),
(6, 'MOV-20261206-00006', 'STOCK_IN_RECEIPT', 'PURCHASE_ORDER', 'PO-2026-0311', 8, 3, NULL, 'D-04-01-01', 122, 200, 322, 'Aileen Cruz', 'INVENTORY_STAFF', '2026-12-06 09:12:00.000', NULL),
(7, 'MOV-20261206-00007', 'STOCK_IN_TRANSFER', 'TRANSFER_ORDER', 'TO-0442', 6, 2, NULL, 'C-03-01-03', 10, 16, 26, 'Jomar Santos', 'INVENTORY_STAFF', '2026-12-06 15:30:00.000', NULL),
(8, 'MOV-20261207-00008', 'STOCK_OUT_SALES', 'SALES_ORDER', 'SO-104790', 9, 2, 'A-01-02-02', NULL, 6, -6, 0, 'Jomar Santos', 'WAREHOUSE_PERSONNEL', '2026-12-07 10:02:00.000', NULL),
(9, 'MOV-20261207-00009', 'ADJUSTMENT_CYCLE_COUNT', 'CYCLE_COUNT', 'CC-1207-A', 4, 1, NULL, NULL, 23, -1, 22, 'Maricel Dizon', 'INVENTORY_STAFF', '2026-12-07 17:20:00.000', 'Variance found in zone A cycle count'),
(10, 'MOV-20261208-00010', 'STOCK_IN_RETURN', 'RETURN_ORDER', 'RMA-2211', 10, 2, NULL, 'C-03-03-02', 73, 2, 75, 'Jomar Santos', 'INVENTORY_STAFF', '2026-12-08 11:47:00.000', NULL),
(11, 'MOV-20261208-00011', 'BIN_TRANSFER', 'MANUAL', NULL, 1, 1, 'C-03-01-02', 'A-01-01-03', 34, 0, 34, 'Maricel Dizon', 'WAREHOUSE_PERSONNEL', '2026-12-08 14:05:00.000', 'Moved closer to picking face'),
(12, 'MOV-20261208-00012', 'STOCK_OUT_SALES', 'SALES_ORDER', 'SO-104851', 3, 1, 'A-01-02-01', NULL, 6, -2, 4, 'Maricel Dizon', 'WAREHOUSE_PERSONNEL', '2026-12-08 16:32:00.000', NULL),
(13, 'MOV-20261209-00013', 'ADJUSTMENT_DAMAGE', 'ADJUSTMENT_ORDER', 'ADJ-0087', 7, 3, 'C-03-02-01', NULL, 63, -3, 60, 'Aileen Cruz', 'INVENTORY_STAFF', '2026-12-09 08:15:00.000', 'Bruised during unloading'),
(14, 'MOV-20261209-00014', 'STOCK_IN_RECEIPT', 'PURCHASE_ORDER', 'PO-2026-0319', 5, 2, NULL, 'B-02-02-01', 80, 60, 140, 'Jomar Santos', 'INVENTORY_STAFF', '2026-12-09 09:40:00.000', NULL),
(15, 'MOV-20261209-00015', 'RESERVATION_CREATE', 'RESERVATION', 'RSV-20261209-0041', 2, 1, NULL, NULL, 18, 0, 18, 'System', 'SYSTEM', '2026-12-09 10:58:00.000', NULL),
(16, 'MOV-20261209-00016', 'STOCK_OUT_SALES', 'SALES_ORDER', 'SO-104882', 8, 3, 'D-04-01-01', NULL, 322, -12, 310, 'Aileen Cruz', 'WAREHOUSE_PERSONNEL', '2026-12-09 11:24:00.000', NULL);

SET FOREIGN_KEY_CHECKS = 1;