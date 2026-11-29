-- ==============================================================================
-- V9: SEO, trust pages and editable checkout labels
--  - Policy pages (Refund, Terms, Privacy, Shipping) editable in Settings > Policies.
--    Empty = the built-in draft is shown (see utils/policies.ts).
--  - Admin-editable checkout payment labels (EN/BN).
--  - Bangla versions of the home hero texts.
--  - previous_slugs on products/categories: old URLs 301 to the new slug after a rename.
--  - products.updated_at for sitemap <lastmod>.
-- Run once in the Supabase SQL Editor on existing sites. New sites get this
-- from supabase_setup.sql.
-- ==============================================================================

ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS policy_refund TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS policy_terms TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS policy_privacy TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS policy_shipping TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS checkout_labels JSONB DEFAULT '{}'::JSONB;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS hero_badge_text_bn TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS hero_title_bn TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS hero_subtitle_bn TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS hero_description_bn TEXT DEFAULT '';
-- Search result title/description for the home page (empty = built-in default)
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS seo_home_title TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS seo_home_description TEXT DEFAULT '';

ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS previous_slugs TEXT[] DEFAULT '{}';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS previous_slugs TEXT[] DEFAULT '{}';
CREATE INDEX IF NOT EXISTS idx_categories_previous_slugs ON public.categories USING GIN (previous_slugs);
CREATE INDEX IF NOT EXISTS idx_products_previous_slugs ON public.products USING GIN (previous_slugs);

-- Existing products start from their created date; new rows default to now
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;
UPDATE public.products SET updated_at = COALESCE(created_at, NOW()) WHERE updated_at IS NULL;
ALTER TABLE public.products ALTER COLUMN updated_at SET DEFAULT NOW();

CREATE OR REPLACE FUNCTION public.set_products_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_products_updated_at();

NOTIFY pgrst, 'reload schema';
