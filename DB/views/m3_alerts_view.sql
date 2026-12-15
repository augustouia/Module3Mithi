-- M3 Alerts View (Active with Priority Order)
-- Run in: ecommerce database (after all tables created)

SET NAMES utf8mb4;

DROP VIEW IF EXISTS `m3_alerts_view`;
CREATE VIEW `m3_alerts_view` AS
SELECT
  a.*, p.`sku`, p.`name` AS product_name, w.`code` AS warehouse_code
FROM `m3_alerts` a
JOIN `m3_inventory` p ON a.`product_id` = p.`id`
JOIN `m3_warehouses` w ON a.`warehouse_id` = w.`id`
WHERE a.`status` IN ('ACTIVE','ACKNOWLEDGED')
ORDER BY
  CASE a.`priority`
    WHEN 'CRITICAL' THEN 1
    WHEN 'HIGH' THEN 2
    WHEN 'MEDIUM' THEN 3
    WHEN 'LOW' THEN 4
  END,
  a.`created_at` ASC;