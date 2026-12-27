-- Initial schema for the Railway Ticket Booking Platform (MVP simulation).
-- Derived from docs/database/DATABASE_DESIGN.md (§1 ER diagram, §2 entity definitions, §3 constraints and indexes).
-- NOTE: pending open decisions (K1, K4, C3, DQ5) are intentionally NOT encoded as constraints.
-- All FKs use ON DELETE RESTRICT (DATABASE_DESIGN.md §3: "ON DELETE RESTRICT for railway/booking/payment history").

-- ============ Identity ============

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  email_verified boolean NOT NULL DEFAULT false,
  name text,
  role text NOT NULL DEFAULT 'PASSENGER',
  demo_user boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  token text NOT NULL UNIQUE,
  expires_at timestamp NOT NULL,
  ip_address text,
  user_agent text
);

CREATE TABLE staff_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'PENDING',
  approved_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  decided_at timestamp
);

-- ============ Railway data (DEMO DATA; is_demo enforcement pending K4) ============

CREATE TABLE stations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text,
  is_demo boolean NOT NULL DEFAULT true
);

CREATE TABLE trains (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text,
  is_demo boolean NOT NULL DEFAULT true
);

CREATE TABLE seat_classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text
);

CREATE TABLE routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  train_id uuid NOT NULL REFERENCES trains(id) ON DELETE RESTRICT,
  origin_station_id uuid NOT NULL REFERENCES stations(id) ON DELETE RESTRICT,
  destination_station_id uuid NOT NULL REFERENCES stations(id) ON DELETE RESTRICT,
  is_demo boolean NOT NULL DEFAULT true,
  UNIQUE (train_id, origin_station_id, destination_station_id)
);

CREATE TABLE route_stops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id uuid NOT NULL REFERENCES routes(id) ON DELETE RESTRICT,
  station_id uuid NOT NULL REFERENCES stations(id) ON DELETE RESTRICT,
  stop_sequence integer NOT NULL,
  arrival_time time,
  departure_time time,
  UNIQUE (route_id, stop_sequence),
  UNIQUE (route_id, station_id)
);

CREATE TABLE schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  train_id uuid NOT NULL REFERENCES trains(id) ON DELETE RESTRICT,
  route_id uuid NOT NULL REFERENCES routes(id) ON DELETE RESTRICT,
  effective_from date NOT NULL,
  effective_to date NOT NULL,
  running_days integer[],
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE coaches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  train_id uuid NOT NULL REFERENCES trains(id) ON DELETE RESTRICT,
  seat_class_id uuid NOT NULL REFERENCES seat_classes(id) ON DELETE RESTRICT,
  coach_code text NOT NULL,
  UNIQUE (train_id, coach_code)
);

CREATE TABLE fares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id uuid NOT NULL REFERENCES routes(id) ON DELETE RESTRICT,
  seat_class_id uuid NOT NULL REFERENCES seat_classes(id) ON DELETE RESTRICT,
  amount numeric NOT NULL,
  currency text NOT NULL,
  effective_from date NOT NULL,
  effective_to date NOT NULL,
  UNIQUE (route_id, seat_class_id, effective_from)
);

-- ============ Inventory and booking ============

CREATE TABLE seat_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  train_id uuid NOT NULL REFERENCES trains(id) ON DELETE RESTRICT,
  travel_date date NOT NULL,
  coach_id uuid NOT NULL REFERENCES coaches(id) ON DELETE RESTRICT,
  seat_class_id uuid NOT NULL REFERENCES seat_classes(id) ON DELETE RESTRICT,
  capacity integer NOT NULL DEFAULT 0 CHECK (capacity >= 0),
  held_count integer NOT NULL DEFAULT 0 CHECK (held_count >= 0),
  confirmed_count integer NOT NULL DEFAULT 0 CHECK (confirmed_count >= 0),
  available_count integer NOT NULL DEFAULT 0 CHECK (available_count >= 0),
  version integer NOT NULL DEFAULT 0,
  UNIQUE (train_id, travel_date, coach_id, seat_class_id),
  CONSTRAINT seat_inventory_capacity_equation
    CHECK (held_count + confirmed_count + available_count = capacity)
);

CREATE TABLE bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  train_id uuid NOT NULL REFERENCES trains(id) ON DELETE RESTRICT,
  travel_date date NOT NULL,
  origin_station_id uuid NOT NULL REFERENCES stations(id) ON DELETE RESTRICT,
  destination_station_id uuid NOT NULL REFERENCES stations(id) ON DELETE RESTRICT,
  coach_id uuid NOT NULL REFERENCES coaches(id) ON DELETE RESTRICT,
  seat_class_id uuid NOT NULL REFERENCES seat_classes(id) ON DELETE RESTRICT,
  status text NOT NULL,
  pnr text UNIQUE,
  total_fare numeric,
  currency text,
  seat_count integer NOT NULL CHECK (seat_count BETWEEN 1 AND 4),
  hold_expires_at timestamp,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE booking_passengers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  passenger_sequence integer NOT NULL,
  name text NOT NULL,
  age integer,
  gender text,
  UNIQUE (booking_id, passenger_sequence)
);

CREATE TABLE seat_holds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE RESTRICT,
  inventory_id uuid NOT NULL REFERENCES seat_inventory(id) ON DELETE RESTRICT,
  seats_held integer NOT NULL CHECK (seats_held > 0),
  status text NOT NULL,
  expires_at timestamp,
  released_at timestamp
);

CREATE TABLE booking_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  request_hash text,
  booking_id uuid REFERENCES bookings(id) ON DELETE RESTRICT,
  created_at timestamp NOT NULL DEFAULT now()
);

-- ============ Payment, cancellation, refund ============

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  provider text NOT NULL DEFAULT 'SIMULATED',
  status text NOT NULL,
  outcome text NOT NULL,
  amount numeric NOT NULL,
  currency text NOT NULL,
  provider_reference text NOT NULL UNIQUE,
  completed_at timestamp
);

CREATE TABLE booking_cancellations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE RESTRICT,
  cancellation_status text NOT NULL,
  seat_release_status text NOT NULL,
  refund_status text NOT NULL,
  requested_at timestamp NOT NULL DEFAULT now(),
  decided_at timestamp
);

CREATE TABLE seat_releases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE RESTRICT,
  inventory_id uuid NOT NULL REFERENCES seat_inventory(id) ON DELETE RESTRICT,
  seats_restored integer NOT NULL CHECK (seats_restored > 0),
  status text NOT NULL,
  released_at timestamp
);

CREATE TABLE refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  payment_id uuid NOT NULL REFERENCES payments(id) ON DELETE RESTRICT,
  status text NOT NULL,
  amount numeric NOT NULL,
  currency text NOT NULL,
  processed_at timestamp
);

-- ============ Configuration and audit ============

CREATE TABLE system_settings (
  key text PRIMARY KEY,
  value jsonb,
  scope text,
  updated_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  action text NOT NULL,
  entity_type text,
  entity_id uuid,
  metadata jsonb,
  created_at timestamp NOT NULL DEFAULT now()
);

-- ============ Indexes (DATABASE_DESIGN.md §3) ============

CREATE INDEX idx_seat_inventory_train_date_class
  ON seat_inventory (train_id, travel_date, seat_class_id);

CREATE INDEX idx_seat_holds_status_expires
  ON seat_holds (status, expires_at);

CREATE INDEX idx_bookings_user_created
  ON bookings (user_id, created_at DESC);

CREATE INDEX idx_payments_booking
  ON payments (booking_id);

CREATE INDEX idx_refunds_booking
  ON refunds (booking_id);

CREATE INDEX idx_audit_logs_created_actor
  ON audit_logs (created_at, actor_user_id);

CREATE INDEX idx_schedules_train_effective
  ON schedules (train_id, effective_from, effective_to);

CREATE INDEX idx_route_stops_route_sequence
  ON route_stops (route_id, stop_sequence);
