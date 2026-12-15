-- ============================================================
-- M3 MODULE - COMPLETE INSTALLATION SCRIPT
-- Database: mithi_v2 (TiDB Cloud / MySQL)
-- Run order: Core Extensions → Inventory Scheduling → Tables → Views
-- In Navicat: Select mithi_v2 database, then execute each file individually
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- STEP 1: CORE TABLE EXTENSIONS (Adds M3 columns to core tables)
-- ============================================================

SOURCE m3_core_extensions.sql;

-- ============================================================
-- STEP 2: INVENTORY SCHEDULING SYSTEM (New tables + views)
-- ============================================================

SOURCE m3_inventory_scheduling.sql;

-- ============================================================
-- STEP 3: M3 TABLES (M3-only tables)
-- ============================================================

SOURCE tables/m3_warehouses.sql;
SOURCE tables/m3_storage_bins.sql;
SOURCE tables/m3_staff.sql;
SOURCE tables/m3_sessions.sql;
SOURCE tables/m3_inventory.sql;
SOURCE tables/m3_movements.sql;
SOURCE tables/m3_reservations.sql;
SOURCE tables/m3_alerts.sql;

-- ============================================================
-- STEP 4: M3 INTERNAL VIEWS
-- ============================================================

SOURCE views/m3_stock_view.sql;
SOURCE views/m3_movements_view.sql;
SOURCE views/m3_alerts_view.sql;

-- ============================================================
-- VERIFICATION
-- ============================================================

SET FOREIGN_KEY_CHECKS = 1;

-- Verify tables exist
SHOW TABLES LIKE 'm3_%';

-- Verify core M3 columns added
SELECT 'warehouses' AS table_name, COUNT(*) AS m3_cols
FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='mithi_v2' AND TABLE_NAME='warehouses' AND COLUMN_NAME LIKE 'm3_%'
UNION ALL SELECT 'products', COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='mithi_v2' AND TABLE_NAME='products' AND COLUMN_NAME LIKE 'm3_%'
UNION ALL SELECT 'storage_bins', COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='mithi_v2' AND TABLE_NAME='storage_bins' AND COLUMN_NAME LIKE 'm3_%'
UNION ALL SELECT 'inventory', COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='mithi_v2' AND TABLE_NAME='inventory' AND COLUMN_NAME LIKE 'm3_%'
UNION ALL SELECT 'low_stock_alerts', COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='mithi_v2' AND TABLE_NAME='low_stock_alerts' AND COLUMN_NAME LIKE 'm3_%';

-- Verify counts
SELECT 'm3_warehouses' AS table_name, COUNT(*) AS count FROM m3_warehouses
UNION ALL SELECT 'm3_storage_bins', COUNT(*) FROM m3_storage_bins
UNION ALL SELECT 'm3_staff', COUNT(*) FROM m3_staff
UNION ALL SELECT 'm3_sessions', COUNT(*) FROM m3_sessions
UNION ALL SELECT 'm3_inventory', COUNT(*) FROM m3_inventory
UNION ALL SELECT 'm3_movements', COUNT(*) FROM m3_movements
UNION ALL SELECT 'm3_reservations', COUNT(*) FROM m3_reservations
UNION ALL SELECT 'm3_alerts', COUNT(*) FROM m3_alerts
UNION ALL SELECT 'm3_delivery_schedules', COUNT(*) FROM m3_delivery_schedules
UNION ALL SELECT 'm3_delivery_schedule_items', COUNT(*) FROM m3_delivery_schedule_items
UNION ALL SELECT 'm3_stock_schedules', COUNT(*) FROM m3_stock_schedules
UNION ALL SELECT 'm3_inventory_audit', COUNT(*) FROM m3_inventory_audit;

-- Verify views
SHOW FULL TABLES WHERE Table_type = 'VIEW' AND Tables_in_mithi_v2 LIKE 'm3_v_%';

-- Verify cross-module FK columns
SELECT
  TABLE_NAME,
  COLUMN_NAME,
  REFERENCED_TABLE_NAME,
  REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'mithi_v2'
  AND TABLE_NAME LIKE 'm3_%'
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, COLUMN_NAME;

-- ============================================================
-- DONE
-- ============================================================
SELECT 'M3 Module installation complete!' AS status;