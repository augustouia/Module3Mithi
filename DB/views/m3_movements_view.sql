-- M3 Movements View (with Product/Warehouse Names)
-- Run in: ecommerce database (after all tables created)

SET NAMES utf8mb4;

DROP VIEW IF EXISTS `m3_movements_view`;
CREATE VIEW `m3_movements_view` AS
SELECT
  m.*, p.`sku`, p.`name` AS product_name, w.`code` AS warehouse_code
FROM `m3_movements` m
JOIN `m3_inventory` p ON m.`product_id` = p.`id`
JOIN `m3_warehouses` w ON m.`warehouse_id` = w.`id`
ORDER BY m.`created_at` DESC;