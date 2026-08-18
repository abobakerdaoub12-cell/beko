-- Create capital_transactions table for capital management and expense tracking
CREATE TABLE IF NOT EXISTS public.capital_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('capital_initial', 'capital_injection', 'expense')),
  category text NOT NULL DEFAULT '',
  amount numeric NOT NULL DEFAULT 0,
  date date NOT NULL DEFAULT CURRENT_DATE,
  description text NOT NULL DEFAULT '',
  vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE SET NULL,
  vehicle_name text NOT NULL DEFAULT '',
  balance_before numeric NOT NULL DEFAULT 0,
  balance_after numeric NOT NULL DEFAULT 0,
  total_capital_before numeric NOT NULL DEFAULT 0,
  total_capital_after numeric NOT NULL DEFAULT 0,
  created_by text NOT NULL DEFAULT '',
  created_by_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.capital_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allow_all_capital_transactions" ON public.capital_transactions;
CREATE POLICY "allow_all_capital_transactions" ON public.capital_transactions FOR ALL
  TO authenticated USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_capital_transactions_date ON public.capital_transactions(date);
CREATE INDEX IF NOT EXISTS idx_capital_transactions_type ON public.capital_transactions(type);
CREATE INDEX IF NOT EXISTS idx_capital_transactions_created_at ON public.capital_transactions(created_at);
