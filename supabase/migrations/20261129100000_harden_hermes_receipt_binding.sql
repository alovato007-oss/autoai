-- Harden the Hermes receipt RPC without rewriting the already-applied v1 migration.
-- The Edge Function verifies the exact raw-body HMAC before invoking this service-role-only wrapper.
-- v2 additionally binds the signed receipt to the task's mission and rejects altered duplicate receipts.
create or replace function jarvis.record_hermes_execution_receipt_v2(
  p_receipt jsonb,
  p_receipt_sha256 text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, jarvis, public
as $$
declare
  v_task_id uuid;
  v_mission_id uuid;
  v_task jarvis.tasks%rowtype;
  v_existing_id uuid;
  v_existing_status text;
  v_existing_digest text;
begin
  if p_receipt is null or jsonb_typeof(p_receipt) <> 'object'
     or p_receipt_sha256 is null
     or p_receipt_sha256 !~ '^[0-9a-f]{64}$'
     or nullif(p_receipt->>'missionId', '') is null
     or nullif(p_receipt->>'hermesRunId', '') is null then
    raise exception using errcode = '22023', message = 'invalid receipt contract';
  end if;

  begin
    v_task_id := (p_receipt->>'taskId')::uuid;
    v_mission_id := (p_receipt->>'missionId')::uuid;
  exception when others then
    raise exception using errcode = '22023', message = 'invalid task or mission identifier';
  end;

  select * into v_task
  from jarvis.tasks
  where id = v_task_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'unknown task';
  end if;

  if v_task.mission_id is distinct from v_mission_id then
    raise exception using errcode = '42501', message = 'receipt mission binding failed';
  end if;

  -- A repeated run ID is idempotent only when the exact signed receipt is replayed.
  select id, status, output->>'receipt_sha256'
    into v_existing_id, v_existing_status, v_existing_digest
  from jarvis.executions
  where execution_key = v_task.task_key || ':hermes:' || (p_receipt->>'hermesRunId');

  if found then
    if v_existing_digest is distinct from p_receipt_sha256 then
      raise exception using errcode = '22023', message = 'conflicting duplicate Hermes receipt';
    end if;
    return jsonb_build_object(
      'execution_id', v_existing_id,
      'status', v_existing_status,
      'duplicate', true
    );
  end if;

  return jarvis.record_hermes_execution_receipt(p_receipt, p_receipt_sha256);
end;
$$;

revoke all on function jarvis.record_hermes_execution_receipt_v2(jsonb, text) from public;
revoke all on function jarvis.record_hermes_execution_receipt_v2(jsonb, text) from anon;
revoke all on function jarvis.record_hermes_execution_receipt_v2(jsonb, text) from authenticated;
grant execute on function jarvis.record_hermes_execution_receipt_v2(jsonb, text) to service_role;

comment on function jarvis.record_hermes_execution_receipt_v2(jsonb, text) is
  'Validates task-to-mission binding and exact duplicate receipt digest before delegating to the v1 atomic recorder; service_role only.';
