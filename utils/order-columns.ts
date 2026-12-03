// order_items columns for anything a customer or any staff member can see.
// Deliberately leaves out order_items.buying_price (the cost each item sold at,
// added by supabase_migrate_v10): only Accounts and Analytics read that, server-side.
// List new order_items columns here only if they are safe to show customers.
export const ORDER_ITEM_COLUMNS = 'id, order_id, product_id, quantity, price, selected_variations, created_at'
