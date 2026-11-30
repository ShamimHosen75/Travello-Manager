DROP POLICY IF EXISTS "read permissions" ON public.permissions;
CREATE POLICY "read permissions"
ON public.permissions
FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM public.current_org_ids()));