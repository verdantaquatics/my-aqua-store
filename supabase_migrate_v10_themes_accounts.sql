-- ==============================================================================
-- V10: Storefront themes, low-stock level and simple accounts
--  - store_settings.storefront_theme: the storefront look chosen in
--    Settings > Branding (classic, minimal, editorial, bento, aquascape).
--  - store_settings.low_stock_threshold: the stock level that counts as "low"
--    in Analytics, the Products filter and the daily digest (default 5).
--  - order_items.buying_price: the product's cost price saved on each order item
--    when it is sold, so editing a product's cost later doesn't change past
--    profit. Existing items are filled from today's cost; new items get it from a
--    trigger, so no app code writes it. Never sent to customers or plain staff:
--    those pages list their order_items columns (utils/order-columns.ts).
--  - expenses: the Accounts page's expense list. Read and written only by the
--    server (service role) for the shop owner and admins; no access with the
--    public key.
-- Run once in the Supabase SQL Editor on existing sites. New sites get this
-- from supabase_setup.sql. Safe to run again.
-- ==============================================================================

-- 1. SETTINGS
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS storefront_theme VARCHAR(30) DEFAULT 'classic';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS low_stock_threshold INT DEFAULT 5;

-- 2. COST PRICE ON EACH ORDER ITEM
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS buying_price NUMERIC(10, 2);

-- Existing items: today's cost is the best record there is
UPDATE public.order_items oi
SET buying_price = p.buying_price
FROM public.products p
WHERE oi.product_id = p.id
  AND oi.buying_price IS NULL;

-- New items: copy the product's cost at the moment the item is saved
CREATE OR REPLACE FUNCTION public.set_order_item_buying_price()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.product_id IS NOT NULL THEN
    SELECT p.buying_price INTO NEW.buying_price
    FROM public.products p
    WHERE p.id = NEW.product_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_items_buying_price ON public.order_items;
CREATE TRIGGER trg_order_items_buying_price
  BEFORE INSERT ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.set_order_item_buying_price();

-- 3. EXPENSES (Accounts page)
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Calendar date in Bangladesh time
    spent_on DATE NOT NULL,
    category VARCHAR(30) NOT NULL
        CHECK (category IN ('rent', 'salaries', 'courier', 'ads', 'packaging', 'utilities', 'other')),
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    paid_by VARCHAR(20) DEFAULT 'cash'
        CHECK (paid_by IN ('cash', 'bkash', 'bank')),
    note TEXT DEFAULT NULL,
    created_by VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_expenses_spent_on ON public.expenses(spent_on);

-- RLS on with no policies: the public (anon) and signed-in (authenticated) keys
-- can't read or change expenses. The server uses the service role key.
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.expenses FROM anon, authenticated;

-- 4. REFRESH THE API SCHEMA CACHE
NOTIFY pgrst, 'reload schema';
