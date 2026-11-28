-- Atomically persist a verified Hermes receipt and advance JARVIS state.
-- The Edge Function MUST validate HMAC over the exact raw request body before
-- calling this service-role-only RPC. This function adds task binding,
-- idempotency, state guards, and all-or-nothing persistence.
create or replace function jarvis.record_hermes_execution_receipt(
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
  v_task jarvis.tasks%rowtype;
  v_mission jarvis.missions%rowtype;
  v_execution_id uuid;
  v_execution_status text;
  v_execution_key text;
  v_started_at timestamptz;
  v_completed_at timestamptz;
  v_succeeded boolean;
begin
  if p_receipt is null or jsonb_typeof(p_receipt) <> 'object' then
    raise exception using errcode = '22023', message = 'receipt must be a JSON object';
  end if;

  if p_receipt_sha256 is null or p_receipt_sha256 !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '22023', message = 'invalid receipt digest';
  end if;

  if nullif(p_receipt->>'taskId', '') is null
     or nullif(p_receipt->>'hermesRunId', '') is null
     or nullif(p_receipt->>'nonce', '') is null
     or coalesce(p_receipt->>'status', '') not in ('succeeded', 'failed')
     or nullif(p_receipt->>'completedAt', '') is null then
    raise exception using errcode = '22023', message = 'receipt is missing required fields';
  end if;

  begin
    v_task_id := (p_receipt->>'taskId')::uuid;
    v_completed_at := (p_receipt->>'completedAt')::timestamptz;
    v_started_at := coalesce(
      nullif(p_receipt->>'startedAt', '')::timestamptz,
      now()
    );
  exception when others then
    raise exception using errcode = '22023', message = 'receipt contains an invalid identifier or timestamp';
  end;

  if v_completed_at < v_started_at then
    raise exception using errcode = '22023', message = 'completion precedes execution start';
  end if;

  select * into v_task
  from jarvis.tasks
  where id = v_task_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'unknown task';
  end if;

  select * into v_mission
  from jarvis.missions
  where id = v_task.mission_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'task mission not found';
  end if;

  -- The nonce is created by JARVIS when the task is queued and delivered only
  -- in that task's worker envelope. It binds a signed receipt to one task.
  if v_task.payload->>'hermes_receipt_nonce' is distinct from p_receipt->>'nonce' then
    raise exception using errcode = '42501', message = 'receipt task binding failed';
  end if;

  v_execution_key := v_task.task_key || ':hermes:' || (p_receipt->>'hermesRunId');

  -- The unique execution_key plus task row lock makes retries and concurrent
  -- duplicate deliveries safe. Return the original result without side effects.
  select id, status into v_execution_id, v_execution_status
  from jarvis.executions
  where execution_key = v_execution_key;

  if found then
    return jsonb_build_object(
      'execution_id', v_execution_id,
      'status', v_execution_status,
      'duplicate', true
    );
  end if;

  if v_task.status not in ('queued', 'executing') then
    raise exception using errcode = '55000', message = 'task is not eligible for a Hermes receipt';
  end if;

  if v_mission.status not in ('planned', 'executing', 'retry') then
    raise exception using errcode = '55000', message = 'mission is not eligible for a Hermes receipt';
  end if;

  v_succeeded := p_receipt->>'status' = 'succeeded';

  insert into jarvis.executions (
    execution_key,
    task_id,
    status,
    input,
    output,
    error,
    started_at,
    completed_at
  ) values (
    v_execution_key,
    v_task.id,
    case when v_succeeded then 'succeeded' else 'failed' end,
    v_task.payload,
    jsonb_build_object(
      'result', p_receipt->'result',
      'evidence', coalesce(p_receipt->'evidence', '{}'::jsonb),
      'hermes', jsonb_build_object('run_id', p_receipt->>'hermesRunId'),
      'receipt_sha256', p_receipt_sha256
    ),
    case when v_succeeded then null
      else coalesce(nullif(p_receipt->>'error', ''), 'Hermes reported execution failure')
    end,
    v_started_at,
    v_completed_at
  )
  returning id into v_execution_id;

  insert into jarvis.mission_evidence (
    mission_id,
    evidence_type,
    source,
    payload
  ) values (
    v_mission.id,
    'hermes_execution_receipt',
    'jarvis-agent-execute-v3',
    jsonb_build_object(
      'execution_id', v_execution_id,
      'task_id', v_task.id,
      'hermes_run_id', p_receipt->>'hermesRunId',
      'receipt_sha256', p_receipt_sha256,
      'result', p_receipt->'result',
      'evidence', coalesce(p_receipt->'evidence', '{}'::jsonb),
      'status', p_receipt->>'status'
    )
  );

  update jarvis.tasks
  set status = case when v_succeeded then 'completed' else 'failed' end,
      result = jsonb_build_object(
        'execution_id', v_execution_id,
        'hermes_run_id', p_receipt->>'hermesRunId',
        'result', p_receipt->'result'
      ),
      updated_at = now()
  where id = v_task.id;

  update jarvis.missions
  set status = case when v_succeeded then 'executed' else 'retry' end,
      completed_at = case when v_succeeded then v_completed_at else null end,
      updated_at = now()
  where id = v_mission.id;

  insert into jarvis.events (
    event_type,
    source,
    mission_id,
    task_id,
    payload
  ) values (
    case when v_succeeded then 'mission.executed' else 'mission.execution_failed' end,
    'jarvis-agent-execute-v3',
    v_mission.id,
    v_task.id,
    jsonb_build_object(
      'execution_id', v_execution_id,
      'hermes_run_id', p_receipt->>'hermesRunId',
      'receipt_sha256', p_receipt_sha256,
      'receipt_signature_verified', true
    )
  );

  return jsonb_build_object(
    'execution_id', v_execution_id,
    'status', case when v_succeeded then 'succeeded' else 'failed' end,
    'duplicate', false
  );
end;
$$;

revoke all on function jarvis.record_hermes_execution_receipt(jsonb, text) from public;
revoke all on function jarvis.record_hermes_execution_receipt(jsonb, text) from anon;
revoke all on function jarvis.record_hermes_execution_receipt(jsonb, text) from authenticated;
grant execute on function jarvis.record_hermes_execution_receipt(jsonb, text) to service_role;

comment on function jarvis.record_hermes_execution_receipt(jsonb, text) is
  'Atomically records a JARVIS task-bound Hermes receipt after Edge Function HMAC verification; service_role only.';
