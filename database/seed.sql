-- Seed Data for Demo
-- Password for all demo users: "Demo@123"
-- bcrypt hash of "Demo@123"

-- Demo Admin User
INSERT INTO users (id, email, password_hash, first_name, last_name, role, company_name, base_currency) VALUES
('a0000000-0000-0000-0000-000000000001', 'admin@traveltrack.com', '$2b$10$8K1p/a0dL1LXMeehvYdW5eOPTkIaVoEjT7uHpPDml5lNPHhYGJ.Zy', 'Muhammad', 'Shoaib', 'admin', 'Noor Travel Agency', 'USD'),
('a0000000-0000-0000-0000-000000000002', 'user@traveltrack.com', '$2b$10$8K1p/a0dL1LXMeehvYdW5eOPTkIaVoEjT7uHpPDml5lNPHhYGJ.Zy', 'Ali', 'Khan', 'user', 'Khan Rentals', 'GBP');

-- Demo Clients
INSERT INTO clients (id, user_id, name, email, phone, company, city, country, currency) VALUES
('c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'John Smith', 'john@example.com', '+1-555-0101', 'Smith Holidays', 'New York', 'USA', 'USD'),
('c0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Sarah Johnson', 'sarah@example.com', '+44-20-7946-0958', 'Johnson Properties', 'London', 'UK', 'GBP'),
('c0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'Ahmed Hassan', 'ahmed@example.com', '+92-300-1234567', 'Hassan Travels', 'Karachi', 'Pakistan', 'PKR'),
('c0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', 'Maria Garcia', 'maria@example.com', '+34-91-123-4567', 'Garcia Tours', 'Madrid', 'Spain', 'EUR'),
('c0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', 'David Wilson', 'david@example.com', '+1-555-0202', 'Wilson Rentals', 'Miami', 'USA', 'USD');

-- Demo Commission Rules
INSERT INTO commission_rules (id, user_id, client_id, name, type, value, description, is_default) VALUES
('r0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', NULL, 'Standard 10%', 'percentage', 10.0000, 'Default commission rate', true),
('r0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'VIP Client - John', 'percentage', 15.0000, 'Higher rate for VIP client', false),
('r0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002', 'Sarah Fixed Fee', 'fixed', 150.0000, 'Fixed commission per booking', false),
('r0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000003', 'Ahmed Standard', 'percentage', 12.0000, 'Standard rate for Ahmed', false);

-- Demo Bookings
INSERT INTO bookings (id, user_id, client_id, commission_rule_id, booking_reference, description, booking_date, check_in_date, check_out_date, property_name, destination, booking_amount, currency, commission_amount, status) VALUES
('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'r0000000-0000-0000-0000-000000000002', 'BK-2024-001', 'Luxury Beach Villa Booking', '2024-06-15', '2024-07-01', '2024-07-07', 'Ocean View Villa', 'Maldives', 4500.00, 'USD', 675.00, 'completed'),
('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002', 'r0000000-0000-0000-0000-000000000003', 'BK-2024-002', 'London Apartment Rental', '2024-06-20', '2024-08-01', '2024-08-14', 'Chelsea Flat', 'London', 3200.00, 'GBP', 150.00, 'completed'),
('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000003', 'r0000000-0000-0000-0000-000000000004', 'BK-2024-003', 'Northern Areas Tour Package', '2024-07-01', '2024-07-15', '2024-07-22', 'Hunza Valley Resort', 'Pakistan', 250000.00, 'PKR', 30000.00, 'confirmed'),
('b0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000004', 'r0000000-0000-0000-0000-000000000001', 'BK-2024-004', 'Barcelona Vacation Rental', '2024-07-10', '2024-08-05', '2024-08-12', 'Gothic Quarter Apartment', 'Barcelona', 2800.00, 'EUR', 280.00, 'confirmed'),
('b0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000005', 'r0000000-0000-0000-0000-000000000001', 'BK-2024-005', 'Miami Beach Condo', '2024-07-15', '2024-09-01', '2024-09-07', 'South Beach Condo', 'Miami', 3500.00, 'USD', 350.00, 'pending'),
('b0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'r0000000-0000-0000-0000-000000000002', 'BK-2024-006', 'Dubai Penthouse Suite', '2024-08-01', '2024-09-15', '2024-09-22', 'Marina Penthouse', 'Dubai', 8500.00, 'USD', 1275.00, 'confirmed');

-- Demo Expenses
INSERT INTO expenses (id, user_id, booking_id, client_id, category, description, amount, currency, expense_date) VALUES
('e0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'hotel', 'Resort booking advance payment', 2000.00, 'USD', '2024-06-15'),
('e0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'transport', 'Airport transfer arrangement', 150.00, 'USD', '2024-06-16'),
('e0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000002', 'hotel', 'Apartment cleaning service', 200.00, 'GBP', '2024-07-30'),
('e0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', NULL, NULL, 'office', 'Office rent - July 2024', 1200.00, 'USD', '2024-07-01'),
('e0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', NULL, NULL, 'marketing', 'Google Ads - Travel campaign', 500.00, 'USD', '2024-07-05'),
('e0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000003', 'transport', 'Tour bus rental', 45000.00, 'PKR', '2024-07-10'),
('e0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000003', 'food', 'Catering for tour group', 25000.00, 'PKR', '2024-07-12'),
('e0000000-0000-0000-0000-000000000008', 'a0000000-0000-0000-0000-000000000001', NULL, NULL, 'miscellaneous', 'Software subscription', 49.99, 'USD', '2024-07-01');

-- Demo Invoices
INSERT INTO invoices (id, user_id, client_id, invoice_number, issue_date, due_date, currency, subtotal, tax_rate, tax_amount, total, status) VALUES
('i0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'INV-2024-001', '2024-07-08', '2024-08-08', 'USD', 675.00, 5.00, 33.75, 708.75, 'paid'),
('i0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002', 'INV-2024-002', '2024-08-15', '2024-09-15', 'GBP', 150.00, 20.00, 30.00, 180.00, 'sent'),
('i0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000004', 'INV-2024-003', '2024-08-12', '2024-09-12', 'EUR', 280.00, 21.00, 58.80, 338.80, 'draft');

-- Demo Invoice Items
INSERT INTO invoice_items (invoice_id, booking_id, description, quantity, unit_price, total) VALUES
('i0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'Commission - Luxury Beach Villa (Maldives)', 1, 675.00, 675.00),
('i0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 'Commission - London Apartment Rental', 1, 150.00, 150.00),
('i0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000004', 'Commission - Barcelona Vacation Rental', 1, 280.00, 280.00);
