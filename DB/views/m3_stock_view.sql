-- M3 Stock View (Real-time Availability)
-- Run in: ecommerce database (after all tables created)

SET NAMES utf8mb4;

DROP VIEW IF EXISTS `m3_stock_view`;
CREATE VIEW `m3_stock_view` AS
SELECT
  p.`id`, p.`sku`, p.`name`, p.`warehouse_id`,
  w.`code` AS warehouse_code,
  p.`bin_code`,
  p.`physical`, p.`reserved`, p.`damaged`,
  (p.`physical` - p.`reserved` - p.`damaged`) AS available,
  p.`reorder_point`,
  CASE
    WHEN (p.`physical` - p.`reserved` - p.`damaged`) <= 0 THEN 'OUT_OF_STOCK'
    WHEN (p.`physical` - p.`reserved` - p.`damaged`) <= p.`reorder_point` THEN 'LOW_STOCK'
    ELSE 'IN_STOCK'
  END AS stock_status
FROM `m3_inventory` p
JOIN `m3_warehouses` w ON p.`warehouse_id` = w.`id`
WHERE w.`is_active` = TRUE;