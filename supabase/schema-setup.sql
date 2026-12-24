-- تفعيل حساب المدرس لأول مرة: كود التفعيل يتحدد وقت النشر (هاش فقط محفوظ هنا)
insert into public.ict_teacher(id, setup_hash, setup_used)
values (1, public.ict_sha('__SETUP_CODE__'), false)
on conflict (id) do nothing;
