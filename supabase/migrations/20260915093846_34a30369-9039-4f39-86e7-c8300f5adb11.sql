revoke all on function public.create_supplier(uuid, text, public.supplier_type, text, text, text, text, text, numeric, numeric, text) from anon, public;
revoke all on function public.create_supplier_bill(uuid, uuid, jsonb, date, date, text, numeric, numeric, text) from anon, public;
revoke all on function public.create_supplier_bill_from_tickets(uuid, uuid, uuid[], date, date, text) from anon, public;
revoke all on function public.post_supplier_bill(uuid, uuid) from anon, public;
revoke all on function public.void_supplier_bill(uuid, uuid, text) from anon, public;
revoke all on function public.create_supplier_payment(uuid, uuid, numeric, uuid, jsonb, date, public.payment_method, text, text) from anon, public;

grant execute on function public.create_supplier(uuid, text, public.supplier_type, text, text, text, text, text, numeric, numeric, text) to authenticated;
grant execute on function public.create_supplier_bill(uuid, uuid, jsonb, date, date, text, numeric, numeric, text) to authenticated;
grant execute on function public.create_supplier_bill_from_tickets(uuid, uuid, uuid[], date, date, text) to authenticated;
grant execute on function public.post_supplier_bill(uuid, uuid) to authenticated;
grant execute on function public.void_supplier_bill(uuid, uuid, text) to authenticated;
grant execute on function public.create_supplier_payment(uuid, uuid, numeric, uuid, jsonb, date, public.payment_method, text, text) to authenticated;