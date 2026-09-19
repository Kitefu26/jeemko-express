-- ============================================================
-- JEEM'KO EXPRESS
-- Seed Data
-- Données initiales de développement
-- ============================================================


-- ============================================================
-- DELIVERY ZONES
-- ============================================================

INSERT INTO delivery_zones (
    id,
    name,
    description
)
VALUES
(
    '10000000-0000-0000-0000-000000000001',
    'Zone A',
    'Zone de démonstration A'
),
(
    '10000000-0000-0000-0000-000000000002',
    'Zone B',
    'Zone de démonstration B'
),
(
    '10000000-0000-0000-0000-000000000003',
    'Zone C',
    'Zone de démonstration C'
);


-- ============================================================
-- LOCALITIES - ZONE A
-- ============================================================

INSERT INTO localities (
    zone_id,
    name
)
VALUES
(
    '10000000-0000-0000-0000-000000000001',
    'Almadies'
),
(
    '10000000-0000-0000-0000-000000000001',
    'Ngor'
),
(
    '10000000-0000-0000-0000-000000000001',
    'Ouakam'
);


-- ============================================================
-- LOCALITIES - ZONE B
-- ============================================================

INSERT INTO localities (
    zone_id,
    name
)
VALUES
(
    '10000000-0000-0000-0000-000000000002',
    'Liberté 6'
),
(
    '10000000-0000-0000-0000-000000000002',
    'Mermoz'
),
(
    '10000000-0000-0000-0000-000000000002',
    'Sacré-Cœur'
);


-- ============================================================
-- LOCALITIES - ZONE C
-- ============================================================

INSERT INTO localities (
    zone_id,
    name
)
VALUES
(
    '10000000-0000-0000-0000-000000000003',
    'Pikine'
),
(
    '10000000-0000-0000-0000-000000000003',
    'Guédiawaye'
),
(
    '10000000-0000-0000-0000-000000000003',
    'Thiaroye'
);


-- ============================================================
-- PRICING RULES
-- Tarifs fictifs de développement
-- ============================================================

-- Zone A -> Zone A
INSERT INTO pricing_rules (
    pickup_zone_id,
    delivery_zone_id,
    price
)
VALUES (
    '10000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    1500
);

-- Zone A -> Zone B
INSERT INTO pricing_rules (
    pickup_zone_id,
    delivery_zone_id,
    price
)
VALUES (
    '10000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000002',
    2000
);

-- Zone A -> Zone C
INSERT INTO pricing_rules (
    pickup_zone_id,
    delivery_zone_id,
    price
)
VALUES (
    '10000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000003',
    3000
);


-- Zone B -> Zone A
INSERT INTO pricing_rules (
    pickup_zone_id,
    delivery_zone_id,
    price
)
VALUES (
    '10000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001',
    2000
);

-- Zone B -> Zone B
INSERT INTO pricing_rules (
    pickup_zone_id,
    delivery_zone_id,
    price
)
VALUES (
    '10000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000002',
    1500
);

-- Zone B -> Zone C
INSERT INTO pricing_rules (
    pickup_zone_id,
    delivery_zone_id,
    price
)
VALUES (
    '10000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000003',
    2500
);


-- Zone C -> Zone A
INSERT INTO pricing_rules (
    pickup_zone_id,
    delivery_zone_id,
    price
)
VALUES (
    '10000000-0000-0000-0000-000000000003',
    '10000000-0000-0000-0000-000000000001',
    3000
);

-- Zone C -> Zone B
INSERT INTO pricing_rules (
    pickup_zone_id,
    delivery_zone_id,
    price
)
VALUES (
    '10000000-0000-0000-0000-000000000003',
    '10000000-0000-0000-0000-000000000002',
    2500
);

-- Zone C -> Zone C
INSERT INTO pricing_rules (
    pickup_zone_id,
    delivery_zone_id,
    price
)
VALUES (
    '10000000-0000-0000-0000-000000000003',
    '10000000-0000-0000-0000-000000000003',
    1500
);