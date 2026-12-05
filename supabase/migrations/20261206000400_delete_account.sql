-- Phase 7, step 30: users can delete their own account from the Account page.
-- Deleting the auth user cascades to the profile and every progress row (see the earlier migrations), so this is
-- all it takes. security definer so it can reach auth.users; it only ever deletes the caller.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'delete_my_account: not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
