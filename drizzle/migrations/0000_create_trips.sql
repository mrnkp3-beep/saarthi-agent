CREATE TABLE public.trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  itinerary jsonb NOT NULL DEFAULT '{}'::jsonb,
  chat jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX trips_user_id_updated_at_idx ON public.trips (user_id, updated_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trips TO authenticated;
GRANT ALL ON public.trips TO service_role;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their trips" ON public.trips FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners create their trips" ON public.trips FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners update their trips" ON public.trips FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners delete their trips" ON public.trips FOR DELETE TO authenticated USING (user_id = (select auth.uid()));