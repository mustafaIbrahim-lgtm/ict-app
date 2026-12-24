-- ===== teacher auth =====
create or replace function public.ict_teacher_status() returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare r public.ict_teacher;
begin
  select * into r from public.ict_teacher where id = 1;
  if not found then return jsonb_build_object('needs_setup', true); end if;
  return jsonb_build_object('needs_setup', (r.pass_hash is null));
end $$;

create or replace function public.ict_teacher_setup(p_phone text, p_setup_code text, p_password text) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare r public.ict_teacher; t text;
begin
  if length(coalesce(p_password,'')) < 8 then raise exception 'الباسورد لازم 8 حروف على الأقل'; end if;
  if length(trim(coalesce(p_phone,''))) < 8 then raise exception 'اكتب رقم موبايل صح'; end if;
  select * into r from public.ict_teacher where id = 1;
  if not found then raise exception 'حساب المدرس مش متظبط على السيرفر'; end if;
  if r.pass_hash is not null or r.setup_used then raise exception 'الحساب اتفعّل قبل كده — ادخل بالباسورد'; end if;
  if r.setup_hash is null or r.setup_hash <> public.ict_sha(upper(trim(coalesce(p_setup_code,'')))) then
    raise exception 'كود التفعيل غلط';
  end if;
  update public.ict_teacher
     set phone = trim(p_phone), pass_hash = extensions.crypt(p_password, extensions.gen_salt('bf')),
         setup_used = true, setup_hash = null, updated_at = now()
   where id = 1;
  t := public.ict_new_session('teacher', null);
  return jsonb_build_object('token', t);
end $$;

create or replace function public.ict_teacher_login(p_phone text, p_password text) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare r public.ict_teacher; t text;
begin
  select * into r from public.ict_teacher where id = 1;
  if not found or r.pass_hash is null then raise exception 'الحساب لسه ما اتفعّلش'; end if;
  if trim(coalesce(p_phone,'')) <> coalesce(r.phone,'') then raise exception 'الرقم أو الباسورد غلط'; end if;
  if extensions.crypt(coalesce(p_password,''), r.pass_hash) <> r.pass_hash then raise exception 'الرقم أو الباسورد غلط'; end if;
  t := public.ict_new_session('teacher', null);
  return jsonb_build_object('token', t);
end $$;

-- ===== students =====
create or replace function public.ict_student_register(p_name text, p_phone text, p_password text, p_invite text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare gid uuid; c text; sid uuid; nm text; ph text; gname text; t text; tries int := 0;
begin
  nm := trim(coalesce(p_name,''));
  ph := trim(coalesce(p_phone,''));
  if length(nm) < 3 then raise exception 'اكتب اسمك كامل'; end if;
  if length(ph) < 8 then raise exception 'اكتب رقم موبايل صح'; end if;
  if length(coalesce(p_password,'')) < 6 then raise exception 'الباسورد 6 حروف أو أرقام على الأقل'; end if;
  if exists (select 1 from public.ict_students where phone = ph) then
    raise exception 'الرقم ده متسجل قبل كده — ادخل بالرقم والباسورد';
  end if;

  if p_invite is not null and length(trim(p_invite)) > 0 then
    select id, name into gid, gname from public.ict_groups where invite_code = upper(trim(p_invite));
    if gid is null then raise exception 'كود المجموعة غلط'; end if;
  end if;

  loop
    tries := tries + 1;
    c := public.ict_rand(6);
    exit when not exists (select 1 from public.ict_students where code = c);
    if tries > 20 then raise exception 'حاول تاني'; end if;
  end loop;

  insert into public.ict_students(name, phone, group_id, code, pass_hash, last_seen)
  values (nm, ph, gid, c, extensions.crypt(p_password, extensions.gen_salt('bf')), now())
  returning id into sid;

  t := public.ict_new_session('student', sid);
  return jsonb_build_object('token', t, 'code', c, 'name', nm, 'group', gname);
end $$;

create or replace function public.ict_student_login(p_phone text, p_password text) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare s public.ict_students; gname text; t text;
begin
  select * into s from public.ict_students where phone = trim(coalesce(p_phone,'')) limit 1;
  if not found or s.pass_hash is null then raise exception 'الرقم أو الباسورد غلط'; end if;
  if extensions.crypt(coalesce(p_password,''), s.pass_hash) <> s.pass_hash then raise exception 'الرقم أو الباسورد غلط'; end if;
  update public.ict_students set last_seen = now() where id = s.id;
  select name into gname from public.ict_groups where id = s.group_id;
  t := public.ict_new_session('student', s.id);
  return jsonb_build_object('token', t, 'code', s.code, 'name', s.name, 'group', gname);
end $$;

create or replace function public.ict_student_change_pass(p_token text, p_old text, p_new text) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare sid uuid; s public.ict_students;
begin
  sid := public.ict_student_from_token(p_token);
  if length(coalesce(p_new,'')) < 6 then raise exception 'الباسورد الجديد 6 حروف أو أرقام على الأقل'; end if;
  select * into s from public.ict_students where id = sid;
  if s.pass_hash is not null and extensions.crypt(coalesce(p_old,''), s.pass_hash) <> s.pass_hash then
    raise exception 'الباسورد القديم غلط';
  end if;
  update public.ict_students set pass_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = sid;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.ict_student_me(p_token text) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare sid uuid; s public.ict_students; gname text; res jsonb;
begin
  sid := public.ict_student_from_token(p_token);
  select * into s from public.ict_students where id = sid;
  select name into gname from public.ict_groups where id = s.group_id;
  select coalesce(jsonb_agg(jsonb_build_object(
           'lesson', r.lesson_id, 'score', r.score, 'total', r.total,
           'correct', r.correct, 'wrong', r.wrong, 'at', r.created_at) order by r.created_at desc), '[]'::jsonb)
    into res
    from public.ict_results r where r.student_id = sid;
  return jsonb_build_object('name', s.name, 'code', s.code, 'phone', s.phone, 'group', gname, 'results', res);
end $$;

create or replace function public.ict_save_result(p_token text, p_lesson text, p_score numeric, p_total numeric,
  p_correct int, p_wrong int, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare sid uuid; rid uuid;
begin
  sid := public.ict_student_from_token(p_token);
  if p_lesson is null or length(p_lesson) < 3 then raise exception 'درس غير معروف'; end if;
  if p_total is null or p_total <= 0 or p_total > 1000 then raise exception 'بيانات الدرجة غير صحيحة'; end if;
  if p_score is null or p_score < 0 or p_score > p_total then raise exception 'بيانات الدرجة غير صحيحة'; end if;
  insert into public.ict_results(student_id, lesson_id, score, total, correct, wrong, answers)
  values (sid, p_lesson, p_score, p_total, greatest(coalesce(p_correct,0),0), greatest(coalesce(p_wrong,0),0),
          coalesce(p_answers, '{}'::jsonb))
  returning id into rid;
  update public.ict_students set last_seen = now() where id = sid;
  return jsonb_build_object('ok', true, 'id', rid);
end $$;

-- ===== teacher dashboard =====
create or replace function public.ict_teacher_overview(p_token text) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare gs jsonb; nstud int;
begin
  perform public.ict_teacher_from_token(p_token);
  select count(*) into nstud from public.ict_students;
  select coalesce(jsonb_agg(x order by x->>'name'), '[]'::jsonb) into gs from (
    select jsonb_build_object(
      'id', g.id, 'name', g.name, 'invite_code', g.invite_code,
      'students_count', (select count(*) from public.ict_students s where s.group_id = g.id),
      'attempts', (select count(*) from public.ict_results r join public.ict_students s on s.id = r.student_id where s.group_id = g.id),
      'avg_pct', (select round(avg(r.score / nullif(r.total,0) * 100))::int
                    from public.ict_results r join public.ict_students s on s.id = r.student_id
                   where s.group_id = g.id)
    ) as x
    from public.ict_groups g
  ) t;
  return jsonb_build_object('teacher', 'مستر مصطفى', 'students', nstud, 'groups', gs);
end $$;

create or replace function public.ict_teacher_group(p_token text, p_group uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare g public.ict_groups; st jsonb;
begin
  perform public.ict_teacher_from_token(p_token);
  select * into g from public.ict_groups where id = p_group;
  if not found then raise exception 'المجموعة غير موجودة'; end if;
  select coalesce(jsonb_agg(x order by x->>'name'), '[]'::jsonb) into st from (
    select jsonb_build_object(
      'id', s.id, 'name', s.name, 'code', s.code, 'phone', s.phone,
      'lessons_solved', (select count(distinct r.lesson_id) from public.ict_results r where r.student_id = s.id),
      'avg_pct', (select round(avg(r.score / nullif(r.total,0) * 100))::int from public.ict_results r where r.student_id = s.id),
      'last_at', (select max(r.created_at) from public.ict_results r where r.student_id = s.id)
    ) as x
    from public.ict_students s where s.group_id = g.id
  ) t;
  return jsonb_build_object('group', jsonb_build_object('id', g.id, 'name', g.name, 'invite_code', g.invite_code),
                            'students', st);
end $$;

create or replace function public.ict_teacher_student(p_token text, p_student uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare s public.ict_students; gname text; res jsonb;
begin
  perform public.ict_teacher_from_token(p_token);
  select * into s from public.ict_students where id = p_student;
  if not found then raise exception 'الطالب غير موجود'; end if;
  select name into gname from public.ict_groups where id = s.group_id;
  select coalesce(jsonb_agg(jsonb_build_object(
           'lesson', r.lesson_id, 'score', r.score, 'total', r.total, 'correct', r.correct,
           'wrong', r.wrong, 'at', r.created_at, 'answers', r.answers) order by r.created_at desc), '[]'::jsonb)
    into res
    from (select * from public.ict_results where student_id = p_student order by created_at desc limit 60) r;
  return jsonb_build_object('student', jsonb_build_object('id', s.id, 'name', s.name, 'code', s.code,
                            'phone', s.phone, 'group', gname), 'results', res);
end $$;

create or replace function public.ict_teacher_create_group(p_token text, p_name text) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare c text; gid uuid; tries int := 0;
begin
  perform public.ict_teacher_from_token(p_token);
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'اكتب اسم المجموعة'; end if;
  loop
    tries := tries + 1;
    c := public.ict_rand(6);
    exit when not exists (select 1 from public.ict_groups where invite_code = c);
    if tries > 20 then raise exception 'حاول تاني'; end if;
  end loop;
  insert into public.ict_groups(name, invite_code) values (trim(p_name), c) returning id into gid;
  return jsonb_build_object('id', gid, 'name', trim(p_name), 'invite_code', c);
end $$;

create or replace function public.ict_teacher_add_student(p_token text, p_group uuid, p_name text, p_phone text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare c text; pw text; sid uuid; tries int := 0;
begin
  perform public.ict_teacher_from_token(p_token);
  if not exists (select 1 from public.ict_groups where id = p_group) then raise exception 'المجموعة غير موجودة'; end if;
  if length(trim(coalesce(p_name,''))) < 3 then raise exception 'اكتب اسم الطالب'; end if;
  loop
    tries := tries + 1;
    c := public.ict_rand(6);
    exit when not exists (select 1 from public.ict_students where code = c);
    if tries > 20 then raise exception 'حاول تاني'; end if;
  end loop;
  pw := public.ict_rand(8);
  insert into public.ict_students(name, phone, group_id, code, pass_hash)
  values (trim(p_name), nullif(trim(coalesce(p_phone,'')),''), p_group, c,
          extensions.crypt(pw, extensions.gen_salt('bf')))
  returning id into sid;
  return jsonb_build_object('id', sid, 'code', c, 'temp_password', pw);
end $$;

-- ===== grants =====
grant execute on function
  public.ict_teacher_status(), public.ict_teacher_setup(text,text,text), public.ict_teacher_login(text,text),
  public.ict_student_register(text,text,text,text), public.ict_student_login(text,text), public.ict_student_me(text),
  public.ict_student_change_pass(text,text,text),
  public.ict_save_result(text,text,numeric,numeric,int,int,jsonb),
  public.ict_teacher_overview(text), public.ict_teacher_group(text,uuid), public.ict_teacher_student(text,uuid),
  public.ict_teacher_create_group(text,text), public.ict_teacher_add_student(text,uuid,text,text)
to anon, authenticated;
