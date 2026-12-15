-- M3 Inventory Seed Data (10 products)
-- Run in: ecommerce database (after 05_m3_inventory.sql, m3_warehouses_seed.sql, m3_storage_bins_seed.sql)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

INSERT INTO `m3_inventory` (`id`, `sku`, `name`, `brand`, `store`, `category`, `uom`, `image`, `reorder_point`, `reorder_qty`, `avg_cost`, `abc`, `warehouse_id`, `bin_code`, `lot_number`, `expiry_date`, `physical`, `reserved`, `damaged`) VALUES
(1, 'MTH-ELC-0001', 'Lenovo IdeaPad Slim 5 14"', 'Lenovo', 'Mithi Tech Hub', 'Electronics', 'PCS', '/products/laptop.png', 10, 25, 42999.00, 'A', 1, 'A-01-01-03', 'LOT-2611-LNV', NULL, 34, 6, 1),
(2, 'MTH-ELC-0002', 'Smart Watch Pro', 'Mithi Tech', 'Mithi Tech Hub', 'Electronics', 'PCS', '/products/smartwatch.png', 15, 40, 2499.00, 'A', 1, 'B-02-01-02', NULL, NULL, 18, 9, 0),
(3, 'MTH-ELC-0003', '4K Camera Kit', 'Lumina', 'Mithi Tech Hub', 'Electronics', 'PCS', '/products/camera.png', 5, 12, 9999.00, 'A', 1, 'A-01-02-01', NULL, NULL, 4, 4, 0),
(4, 'MTH-JWL-0005', 'Heritage Gold Pendant', 'Mithi Atelier', 'Mithi Atelier', 'Jewelry', 'PCS', '/products/pendant.png', 8, 20, 3500.00, 'B', 1, 'A-01-03-02', 'LOT-2610-ATL', NULL, 22, 3, 0),
(5, 'MTH-HOM-0008', 'Aroma Diffuser', 'Casa Mithi', 'Casa Mithi', 'Home & Living', 'PCS', '/products/diffuser.png', 40, 120, 620.00, 'B', 2, 'B-02-02-01', NULL, NULL, 140, 12, 2),
(6, 'MTH-HOM-0011', 'Handwoven Storage Basket', 'Casa Mithi', 'Casa Mithi', 'Home & Living', 'PCS', '/products/basket.png', 25, 60, 780.00, 'C', 2, 'C-03-01-03', NULL, NULL, 26, 4, 0),
(7, 'MTH-GRC-0017', 'Zambales Mangoes 1kg', 'Sari-Sari Select', 'Sari-Sari Select', 'Groceries', 'BOX', '/products/mangoes.png', 50, 150, 180.00, 'B', 3, 'C-03-02-01', 'LOT-2612-MNG', '2026-12-14', 60, 18, 3),
(8, 'MTH-GRC-0018', 'Local Rice 5kg', 'Sari-Sari Select', 'Sari-Sari Select', 'Groceries', 'PCS', '/products/rice.png', 80, 200, 250.00, 'A', 3, 'D-04-01-01', 'LOT-2611-RCE', '2027-05-30', 310, 40, 0),
(9, 'MTH-APP-0016', 'Embroidered Barong Shirt', 'Mithi Atelier', 'Mithi Atelier', 'Apparel', 'PCS', '/products/barong.png', 10, 30, 1450.00, 'C', 2, 'A-01-02-02', NULL, NULL, 0, 0, 0),
(10, 'MTH-HOM-0014', 'Ceramic Dinnerware Set', 'Casa Mithi', 'Casa Mithi', 'Home & Living', 'BOX', '/products/dinnerware.png', 20, 50, 600.00, 'C', 2, 'C-03-03-02', NULL, NULL, 75, 5, 1);

SET FOREIGN_KEY_CHECKS = 1;