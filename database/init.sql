-- ============================================================
-- JEEM'KO EXPRESS
-- PostgreSQL Database Schema
-- MVP V1
-- ============================================================


-- ============================================================
-- EXTENSIONS
-- ============================================================

-- Permet d'utiliser gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";


-- ============================================================
-- ENUMS
-- ============================================================

-- Rôles utilisateurs
CREATE TYPE user_role AS ENUM (
    'CLIENT',
    'DRIVER',
    'ADMIN'
);

-- État d'un compte utilisateur
CREATE TYPE user_status AS ENUM (
    'ACTIVE',
    'SUSPENDED',
    'DISABLED'
);

-- Disponibilité d'un livreur
CREATE TYPE driver_availability AS ENUM (
    'OFFLINE',
    'AVAILABLE',
    'BUSY'
);

-- Statuts d'une livraison
CREATE TYPE delivery_status AS ENUM (
    'PENDING',
    'CONFIRMED',
    'ASSIGNED',
    'ACCEPTED',
    'PICKED_UP',
    'IN_TRANSIT',
    'DELIVERED',
    'CANCELLED',
    'FAILED'
);


-- ============================================================
-- TABLE: users
-- Comptes clients, livreurs et administrateurs
-- ============================================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,

    phone VARCHAR(30) NOT NULL UNIQUE,
    email VARCHAR(255) UNIQUE,

    -- NULL pour les comptes créés exclusivement par OTP
    password_hash TEXT,

    phone_verified_at TIMESTAMPTZ,

    role user_role NOT NULL DEFAULT 'CLIENT',
    status user_status NOT NULL DEFAULT 'ACTIVE',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================
-- TABLE: auth_otp_challenges
-- Challenges OTP hashés et protections anti-abus
-- ============================================================

CREATE TABLE auth_otp_challenges (
    id UUID PRIMARY KEY,
    phone VARCHAR(30) NOT NULL,
    code_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    resend_available_at TIMESTAMPTZ NOT NULL,
    attempt_count INTEGER NOT NULL DEFAULT 0,
    consumed_at TIMESTAMPTZ,
    invalidated_at TIMESTAMPTZ,
    requested_ip_hash VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_auth_otp_attempt_count
        CHECK (attempt_count >= 0 AND attempt_count <= 5)
);

CREATE INDEX idx_auth_otp_challenges_phone_created_at
    ON auth_otp_challenges(phone, created_at);

CREATE INDEX idx_auth_otp_challenges_expires_at
    ON auth_otp_challenges(expires_at);

CREATE INDEX idx_auth_otp_challenges_ip_created_at
    ON auth_otp_challenges(requested_ip_hash, created_at);


-- ============================================================
-- TABLE: drivers
-- Informations spécifiques aux livreurs
-- ============================================================

CREATE TABLE drivers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL UNIQUE,

    vehicle_type VARCHAR(50),
    vehicle_registration VARCHAR(50),

    availability driver_availability
        NOT NULL DEFAULT 'OFFLINE',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_driver_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);


-- ============================================================
-- TABLE: delivery_zones
-- Zones utilisées pour la tarification
--
-- Exemple :
-- Zone A
-- Zone B
-- Zone C
-- ============================================================

CREATE TABLE delivery_zones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(100) NOT NULL UNIQUE,

    description TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================
-- TABLE: localities
-- Quartiers/localités appartenant à une zone tarifaire
--
-- Exemple :
-- Almadies  -> Zone A
-- Ngor      -> Zone A
-- Liberté 6 -> Zone B
-- ============================================================

CREATE TABLE localities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    zone_id UUID NOT NULL,

    name VARCHAR(150) NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_locality_zone
        FOREIGN KEY (zone_id)
        REFERENCES delivery_zones(id),

    CONSTRAINT uq_locality_name
        UNIQUE (name)
);


-- ============================================================
-- TABLE: pricing_rules
-- Matrice tarifaire entre deux zones
--
-- Exemple :
-- Zone A -> Zone B = 2500 FCFA
--
-- Le tarif n'est PAS calculé selon la distance.
-- ============================================================

CREATE TABLE pricing_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    pickup_zone_id UUID NOT NULL,
    delivery_zone_id UUID NOT NULL,

    price NUMERIC(12,2) NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_pricing_pickup_zone
        FOREIGN KEY (pickup_zone_id)
        REFERENCES delivery_zones(id),

    CONSTRAINT fk_pricing_delivery_zone
        FOREIGN KEY (delivery_zone_id)
        REFERENCES delivery_zones(id),

    CONSTRAINT chk_pricing_price
        CHECK (price >= 0),

    -- Une seule règle pour une combinaison départ/destination
    CONSTRAINT uq_pricing_route
        UNIQUE (
            pickup_zone_id,
            delivery_zone_id
        )
);


-- ============================================================
-- TABLE: deliveries
-- Table principale du système
-- ============================================================

CREATE TABLE deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Numéro lisible par le client
    -- Exemple : JEX-2026-000001
    tracking_number VARCHAR(30) NOT NULL UNIQUE,

    -- ========================================================
    -- UTILISATEURS
    -- ========================================================

    -- Client ayant créé la demande
    customer_id UUID NOT NULL,

    -- Livreur affecté
    -- NULL tant qu'aucun livreur n'est attribué
    driver_id UUID,

    -- ========================================================
    -- POINT DE RÉCUPÉRATION
    -- ========================================================

    pickup_locality_id UUID NOT NULL,

    -- Adresse précise donnée par le client
    pickup_address TEXT NOT NULL,

    -- Coordonnées utilisées pour carte/navigation
    -- et non pour le calcul du tarif
    pickup_latitude NUMERIC(9,6) NOT NULL,
    pickup_longitude NUMERIC(9,6) NOT NULL,

    -- ========================================================
    -- DESTINATION
    -- ========================================================

    delivery_locality_id UUID NOT NULL,

    delivery_address TEXT NOT NULL,

    delivery_latitude NUMERIC(9,6) NOT NULL,
    delivery_longitude NUMERIC(9,6) NOT NULL,

    -- ========================================================
    -- DESTINATAIRE
    -- ========================================================

    recipient_name VARCHAR(150) NOT NULL,
    recipient_phone VARCHAR(30) NOT NULL,

    -- ========================================================
    -- COLIS
    -- ========================================================

    package_type VARCHAR(100),

    package_description TEXT,

    package_weight NUMERIC(8,2),

    -- ========================================================
    -- INFORMATIONS DU TRAJET
    --
    -- Ces données peuvent être calculées avec le service
    -- cartographique.
    --
    -- Elles ne déterminent PAS le tarif.
    -- ========================================================

    distance_km NUMERIC(8,2),

    estimated_duration_minutes INTEGER,

    -- ========================================================
    -- TARIF
    --
    -- Le backend détermine les zones grâce aux localités,
    -- cherche pricing_rules puis copie le tarif ici.
    --
    -- Cela permet de conserver le tarif historique même
    -- lorsque la grille tarifaire change.
    -- ========================================================

    price NUMERIC(12,2) NOT NULL,

    -- ========================================================
    -- STATUT
    -- ========================================================

    status delivery_status
        NOT NULL DEFAULT 'PENDING',

    -- Notes facultatives données par le client
    customer_notes TEXT,

    -- ========================================================
    -- DATES
    -- ========================================================

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    assigned_at TIMESTAMPTZ,

    picked_up_at TIMESTAMPTZ,

    delivered_at TIMESTAMPTZ,

    cancelled_at TIMESTAMPTZ,

    -- ========================================================
    -- FOREIGN KEYS
    -- ========================================================

    CONSTRAINT fk_delivery_customer
        FOREIGN KEY (customer_id)
        REFERENCES users(id),

    CONSTRAINT fk_delivery_driver
        FOREIGN KEY (driver_id)
        REFERENCES drivers(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_delivery_pickup_locality
        FOREIGN KEY (pickup_locality_id)
        REFERENCES localities(id),

    CONSTRAINT fk_delivery_delivery_locality
        FOREIGN KEY (delivery_locality_id)
        REFERENCES localities(id),

    -- ========================================================
    -- CHECK CONSTRAINTS
    -- ========================================================

    CONSTRAINT chk_delivery_price
        CHECK (price >= 0),

    CONSTRAINT chk_package_weight
        CHECK (
            package_weight IS NULL
            OR package_weight > 0
        ),

    CONSTRAINT chk_distance
        CHECK (
            distance_km IS NULL
            OR distance_km >= 0
        ),

    CONSTRAINT chk_estimated_duration
        CHECK (
            estimated_duration_minutes IS NULL
            OR estimated_duration_minutes >= 0
        ),

    CONSTRAINT chk_pickup_latitude
        CHECK (
            pickup_latitude BETWEEN -90 AND 90
        ),

    CONSTRAINT chk_pickup_longitude
        CHECK (
            pickup_longitude BETWEEN -180 AND 180
        ),

    CONSTRAINT chk_delivery_latitude
        CHECK (
            delivery_latitude BETWEEN -90 AND 90
        ),

    CONSTRAINT chk_delivery_longitude
        CHECK (
            delivery_longitude BETWEEN -180 AND 180
        )
);


-- ============================================================
-- TABLE: delivery_status_history
-- Historique des changements de statut d'une livraison
-- ============================================================

CREATE TABLE delivery_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    delivery_id UUID NOT NULL,

    status delivery_status NOT NULL,

    -- Utilisateur ayant provoqué le changement.
    -- NULL possible pour une opération automatique.
    changed_by UUID,

    note TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_status_history_delivery
        FOREIGN KEY (delivery_id)
        REFERENCES deliveries(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_status_history_user
        FOREIGN KEY (changed_by)
        REFERENCES users(id)
        ON DELETE SET NULL
);


-- ============================================================
-- TABLE: notifications
-- Notifications internes
-- ============================================================

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL,

    -- Une notification peut être liée à une livraison
    delivery_id UUID,

    title VARCHAR(150) NOT NULL,

    message TEXT NOT NULL,

    type VARCHAR(50) NOT NULL,

    is_read BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    read_at TIMESTAMPTZ,

    CONSTRAINT fk_notification_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_notification_delivery
        FOREIGN KEY (delivery_id)
        REFERENCES deliveries(id)
        ON DELETE CASCADE
);


-- ============================================================
-- TABLE: driver_locations
-- Historique des positions GPS
--
-- La position courante pourra être conservée dans Redis.
-- PostgreSQL sert ici à conserver les positions nécessaires
-- à l'historique.
-- ============================================================

CREATE TABLE driver_locations (
    id BIGSERIAL PRIMARY KEY,

    driver_id UUID NOT NULL,

    delivery_id UUID,

    latitude NUMERIC(9,6) NOT NULL,

    longitude NUMERIC(9,6) NOT NULL,

    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_driver_location_driver
        FOREIGN KEY (driver_id)
        REFERENCES drivers(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_driver_location_delivery
        FOREIGN KEY (delivery_id)
        REFERENCES deliveries(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_driver_location_latitude
        CHECK (
            latitude BETWEEN -90 AND 90
        ),

    CONSTRAINT chk_driver_location_longitude
        CHECK (
            longitude BETWEEN -180 AND 180
        )
);


-- ============================================================
-- TABLE: refresh_tokens
-- Sessions / authentification JWT
-- ============================================================

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL,

    -- Ne jamais stocker le refresh token brut
    token_hash TEXT NOT NULL,

    expires_at TIMESTAMPTZ NOT NULL,

    revoked_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_refresh_token_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);


-- ============================================================
-- INDEXES: users
-- ============================================================

CREATE INDEX idx_users_role
    ON users(role);

CREATE INDEX idx_users_status
    ON users(status);


-- ============================================================
-- INDEXES: drivers
-- ============================================================

CREATE INDEX idx_drivers_availability
    ON drivers(availability);


-- ============================================================
-- INDEXES: delivery_zones
-- ============================================================

CREATE INDEX idx_delivery_zones_active
    ON delivery_zones(is_active);


-- ============================================================
-- INDEXES: localities
-- ============================================================

CREATE INDEX idx_localities_zone
    ON localities(zone_id);

CREATE INDEX idx_localities_active
    ON localities(is_active);


-- ============================================================
-- INDEXES: pricing_rules
-- ============================================================

CREATE INDEX idx_pricing_rules_pickup_zone
    ON pricing_rules(pickup_zone_id);

CREATE INDEX idx_pricing_rules_delivery_zone
    ON pricing_rules(delivery_zone_id);

CREATE INDEX idx_pricing_rules_active
    ON pricing_rules(is_active);


-- ============================================================
-- INDEXES: deliveries
-- ============================================================

CREATE INDEX idx_deliveries_customer
    ON deliveries(customer_id);

CREATE INDEX idx_deliveries_driver
    ON deliveries(driver_id);

CREATE INDEX idx_deliveries_status
    ON deliveries(status);

CREATE INDEX idx_deliveries_created_at
    ON deliveries(created_at DESC);

CREATE INDEX idx_deliveries_customer_status
    ON deliveries(
        customer_id,
        status
    );

CREATE INDEX idx_deliveries_driver_status
    ON deliveries(
        driver_id,
        status
    );

CREATE INDEX idx_deliveries_pickup_locality
    ON deliveries(pickup_locality_id);

CREATE INDEX idx_deliveries_delivery_locality
    ON deliveries(delivery_locality_id);


-- ============================================================
-- INDEXES: delivery_status_history
-- ============================================================

CREATE INDEX idx_status_history_delivery
    ON delivery_status_history(
        delivery_id,
        created_at DESC
    );


-- ============================================================
-- INDEXES: notifications
-- ============================================================

CREATE INDEX idx_notifications_user
    ON notifications(user_id);

CREATE INDEX idx_notifications_delivery
    ON notifications(delivery_id);

CREATE INDEX idx_notifications_unread
    ON notifications(
        user_id,
        is_read
    );

CREATE INDEX idx_notifications_created_at
    ON notifications(created_at DESC);


-- ============================================================
-- INDEXES: driver_locations
-- ============================================================

CREATE INDEX idx_driver_locations_driver
    ON driver_locations(
        driver_id,
        recorded_at DESC
    );

CREATE INDEX idx_driver_locations_delivery
    ON driver_locations(
        delivery_id,
        recorded_at DESC
    );


-- ============================================================
-- INDEXES: refresh_tokens
-- ============================================================

CREATE INDEX idx_refresh_tokens_user
    ON refresh_tokens(user_id);

CREATE INDEX idx_refresh_tokens_expires
    ON refresh_tokens(expires_at);
