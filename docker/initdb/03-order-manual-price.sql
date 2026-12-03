-- ============================================================================
-- Migration: Manual Price Override on Orders (Admin-only custom sale total)
-- Idempotent script compatible with existing databases and Hibernate ddl-auto=update
-- ============================================================================

ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS manual_price_override boolean DEFAULT false;
