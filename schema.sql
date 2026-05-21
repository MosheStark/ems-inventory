-- EMS Inventory Management Schema
-- Paste this into Supabase SQL Editor and click "Run"

CREATE TABLE responders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text CHECK (role IN ('EMT-B', 'AEMT', 'Paramedic', 'First Responder', 'Other')),
  notes text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('ambulance', 'qrv')),
  year integer,
  mileage integer,
  last_service_date date,
  next_service_date date,
  notes text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE equipment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text CHECK (category IN ('Airway', 'Medications', 'Wound Care', 'Cardiac', 'Immobilization', 'PPE', 'Monitoring', 'Misc')),
  quantity integer NOT NULL DEFAULT 0,
  unit text DEFAULT 'each',
  expiration_date date,
  owner_type text NOT NULL DEFAULT 'station' CHECK (owner_type IN ('station', 'responder', 'vehicle')),
  owner_id uuid,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- Indexes for equipment lookups by owner
CREATE INDEX idx_equipment_owner ON equipment (owner_type, owner_id);

-- Disable Row Level Security (open internal app — enable later if auth is added)
ALTER TABLE responders DISABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles DISABLE ROW LEVEL SECURITY;
ALTER TABLE equipment DISABLE ROW LEVEL SECURITY;
