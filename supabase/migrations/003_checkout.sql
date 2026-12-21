BEGIN;
-- 002 created empty staging tables. Refuse to repurpose populated data.
DO $$ BEGIN
 IF EXISTS (SELECT FROM mart.branch_inventory) THEN RAISE EXCEPTION 'Map existing UUID stock to store codes before upgrade'; END IF;
END $$;
ALTER TABLE mart.branch_inventory DROP CONSTRAINT branch_inventory_branch_id_fkey,
 ALTER COLUMN branch_id TYPE text, ALTER COLUMN sku TYPE integer USING sku::integer,
 ADD FOREIGN KEY (sku) REFERENCES mart.products(id);
ALTER TABLE mart.branch_inventory ADD CHECK(reserved=0);
GRANT SELECT, INSERT, UPDATE ON mart.branch_inventory TO mart_runtime;
CREATE POLICY runtime_inventory ON mart.branch_inventory FOR ALL TO mart_runtime USING(true) WITH CHECK(true);
ALTER TABLE mart.orders ADD COLUMN branch TEXT NOT NULL DEFAULT 'vashi';
ALTER TABLE mart.orders ADD COLUMN delivery TEXT NOT NULL DEFAULT '';
ALTER TABLE mart.orders ADD COLUMN fee INTEGER NOT NULL DEFAULT 0;
ALTER TABLE mart.orders ADD COLUMN driver TEXT NOT NULL DEFAULT '';
ALTER TABLE mart.orders ADD COLUMN payment TEXT NOT NULL DEFAULT 'offline';
ALTER TABLE mart.orders ADD COLUMN gateway TEXT;
ALTER TABLE mart.orders ADD COLUMN capture TEXT;
ALTER TABLE mart.events ADD COLUMN branch TEXT NOT NULL DEFAULT 'vashi';
CREATE UNIQUE INDEX gateway_order ON mart.orders(gateway);
CREATE UNIQUE INDEX payment_ref ON mart.orders(capture);
CREATE INDEX branch_slot ON mart.orders(branch,slot,status);
CREATE INDEX pending_payment ON mart.orders(payment,created);
CREATE INDEX branch_log ON mart.events(branch,id);
COMMIT;
