
alter view public.v_trial_balance set (security_invoker = on);

revoke all on function public.current_org_ids() from anon, public;
revoke all on function public.has_permission(uuid, uuid, text) from anon, public;
revoke all on function public.post_journal(uuid, date, text, uuid, text, jsonb) from anon, public;
revoke all on function public.create_organization(text, text, char, text) from anon, public;
revoke all on function public.next_document_number(uuid, text, text) from anon, public, authenticated;
revoke all on function public.seed_org_defaults(uuid) from anon, public, authenticated;

grant execute on function public.current_org_ids() to authenticated;
grant execute on function public.has_permission(uuid, uuid, text) to authenticated;
grant execute on function public.post_journal(uuid, date, text, uuid, text, jsonb) to authenticated;
grant execute on function public.create_organization(text, text, char, text) to authenticated;
grant execute on function public.next_document_number(uuid, text, text) to service_role;
grant execute on function public.seed_org_defaults(uuid) to service_role;
