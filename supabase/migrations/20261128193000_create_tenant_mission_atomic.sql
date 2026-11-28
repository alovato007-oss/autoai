-- Create a tenant-owned mission, its first task, and the audit event atomically.
create or replace function jarvis.create_tenant_mission(
  p_organization_id uuid,
  p_requested_by_user_id uuid,
  p_mission_key text,
  p_title text,
  p_objective text,
  p_priority text,
  p_asset_id uuid,
  p_task_action text,
  p_agent_key text,
  p_context jsonb,
  p_hermes_receipt_nonce text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, jarvis, public
as $$
declare
  v_mission jarvis.missions%rowtype;
  v_task jarvis.tasks%rowtype;
begin
  if p_organization_id is null or p_requested_by_user_id is null then
    raise exception using errcode = '22023', message = 'tenant and requesting user are required';
  end if;
  if nullif(btrim(p_mission_key), '') is null or length(p_mission_key) > 160
     or nullif(btrim(p_title), '') is null or length(p_title) > 160
     or nullif(btrim(p_objective), '') is null or length(p_objective) > 8000
     or coalesce(p_priority, '') not in ('low','normal','high','critical')
     or nullif(btrim(p_task_action), '') is null or length(p_task_action) > 120
     or nullif(btrim(p_agent_key), '') is null or length(p_agent_key) > 120
     or nullif(btrim(p_hermes_receipt_nonce), '') is null
     or p_context is null or jsonb_typeof(p_context) <> 'object' then
    raise exception using errcode = '22023', message = 'invalid mission request';
  end if;

  if not exists (
    select 1 from public.users u
    where u.id = p_requested_by_user_id
      and u.organization_id = p_organization_id
  ) then
    raise exception using errcode = '42501', message = 'requesting user is not a member of this organization';
  end if;

  if p_asset_id is not null and not exists (
    select 1 from jarvis.assets a
    where a.id = p_asset_id
      and a.organization_id = p_organization_id
  ) then
    raise exception using errcode = '42501', message = 'asset is not owned by this organization';
  end if;

  insert into jarvis.missions (
    mission_key,title,objective,asset_id,priority,status,organization_id
  ) values (
    p_mission_key,btrim(p_title),btrim(p_objective),p_asset_id,p_priority,'planned',p_organization_id
  )
  returning * into v_mission;

  insert into jarvis.tasks (
    task_key,mission_id,title,action,status,payload
  ) values (
    p_mission_key || ':task-1',
    v_mission.id,
    'Execute: ' || btrim(p_title),
    btrim(p_task_action),
    'queued',
    jsonb_build_object(
      'agent_key',btrim(p_agent_key),
      'objective',btrim(p_objective),
      'requested_by_user_id',p_requested_by_user_id,
      'hermes_receipt_nonce',p_hermes_receipt_nonce,
      'context',p_context
    )
  )
  returning * into v_task;

  insert into jarvis.events (
    event_type,source,mission_id,task_id,payload
  ) values (
    'mission.created',
    'jarvis-orchestrator-v3',
    v_mission.id,
    v_task.id,
    jsonb_build_object(
      'mission_key',v_mission.mission_key,
      'task_key',v_task.task_key,
      'organization_id',p_organization_id,
      'requested_by_user_id',p_requested_by_user_id,
      'dispatch_state','awaiting_hermes_runtime'
    )
  );

  return jsonb_build_object(
    'mission',jsonb_build_object(
      'id',v_mission.id,'mission_key',v_mission.mission_key,'title',v_mission.title,
      'status',v_mission.status,'organization_id',v_mission.organization_id
    ),
    'task',jsonb_build_object(
      'id',v_task.id,'task_key',v_task.task_key,'title',v_task.title,'status',v_task.status
    ),
    'state','QUEUED_FOR_RUNTIME',
    'execution_state','NOT_STARTED',
    'verification_state','NOT_STARTED',
    'dispatch_started',false,
    'verified',false
  );
end;
$$;

revoke all on function jarvis.create_tenant_mission(uuid,uuid,text,text,text,text,uuid,text,text,jsonb,text) from public;
revoke all on function jarvis.create_tenant_mission(uuid,uuid,text,text,text,text,uuid,text,text,jsonb,text) from anon;
revoke all on function jarvis.create_tenant_mission(uuid,uuid,text,text,text,text,uuid,text,text,jsonb,text) from authenticated;
grant execute on function jarvis.create_tenant_mission(uuid,uuid,text,text,text,text,uuid,text,text,jsonb,text) to service_role;

comment on function jarvis.create_tenant_mission(uuid,uuid,text,text,text,text,uuid,text,text,jsonb,text) is
  'Atomically creates a tenant-owned JARVIS mission, first task, task-bound Hermes nonce, and creation event; service_role only.';
