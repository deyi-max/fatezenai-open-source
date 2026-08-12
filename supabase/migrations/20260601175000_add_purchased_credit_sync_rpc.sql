create or replace function sync_purchased_ask_credits(p_user_id uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total int;
  v_purchased_credits int;
begin
  select coalesce(sum(credits), 0)::int
    into v_total
    from credit_purchases
    where user_id = p_user_id
      and status = 'paid';

  insert into entitlements (user_id, purchased_credits, used_credits)
  values (p_user_id, v_total, 0)
  on conflict (user_id) do nothing;

  update entitlements
    set purchased_credits = greatest(purchased_credits, v_total),
        updated_at = now()
    where user_id = p_user_id
    returning purchased_credits into v_purchased_credits;

  return coalesce(v_purchased_credits, v_total, 0);
end;
$$;

grant execute on function sync_purchased_ask_credits(uuid) to service_role;
