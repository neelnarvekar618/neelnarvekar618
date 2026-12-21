-- MR MART multi-branch foundation, additive staging migration.
-- Apply only after reviewing existing mart schema; no production migration in this PR.
CREATE TABLE IF NOT EXISTS mart.branches (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL,
 address text NOT NULL,
 city text NOT NULL,
 postal_code text NOT NULL,
 latitude numeric(9,6) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
 longitude numeric(9,6) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
 is_active boolean NOT NULL DEFAULT true,
 pickup_enabled boolean NOT NULL DEFAULT true,
 delivery_enabled boolean NOT NULL DEFAULT false,
 delivery_radius_km numeric(7,2) NOT NULL DEFAULT 0 CHECK (delivery_radius_km >= 0),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS mart.branch_inventory (
 branch_id uuid NOT NULL REFERENCES mart.branches(id),
 sku text NOT NULL,
 quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
 reserved integer NOT NULL DEFAULT 0 CHECK (reserved >= 0 AND reserved <= quantity),
 price_paise bigint NOT NULL CHECK (price_paise >= 0),
 revision bigint NOT NULL DEFAULT 0,
 PRIMARY KEY(branch_id,sku)
);
CREATE TABLE IF NOT EXISTS mart.branch_staff (
 branch_id uuid NOT NULL REFERENCES mart.branches(id),
 staff_id uuid NOT NULL,
 role text NOT NULL CHECK (role IN ('branch_admin','picker','packer','delivery')),
 active boolean NOT NULL DEFAULT true,
 PRIMARY KEY(branch_id,staff_id)
);
CREATE INDEX IF NOT EXISTS branches_active_postal_idx ON mart.branches(postal_code) WHERE is_active;
CREATE INDEX IF NOT EXISTS branches_geo_idx ON mart.branches(latitude,longitude) WHERE is_active;
CREATE INDEX IF NOT EXISTS branch_staff_member_idx ON mart.branch_staff(staff_id,branch_id);
-- Keep new tables inaccessible to public clients. Backend must enforce authenticated
-- branch-scoped access before enabling grants; RLS is defense in depth.
ALTER TABLE mart.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE mart.branch_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE mart.branch_staff ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON mart.branches,mart.branch_inventory,mart.branch_staff FROM PUBLIC;
