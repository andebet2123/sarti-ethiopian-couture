
create type public.app_role as enum ('admin', 'user');

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
grant execute on function public.has_role(uuid, public.app_role) to anon, authenticated;

create policy "Users read own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);
create policy "Users read own profile" on public.profiles for select to authenticated using (auth.uid() = id or public.has_role(auth.uid(), 'admin'));
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "Users insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', ''), 120))
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

-- categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name_en text not null check (char_length(name_en) between 1 and 80),
  name_am text not null default '' check (char_length(name_am) <= 80),
  description_en text not null default '' check (char_length(description_en) <= 600),
  description_am text not null default '' check (char_length(description_am) <= 600),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "Anyone views categories" on public.categories for select to anon, authenticated using (true);
create policy "Admins manage categories" on public.categories for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- designs
create table public.designs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  category_id uuid references public.categories(id) on delete set null,
  title_en text not null check (char_length(title_en) between 1 and 120),
  title_am text not null default '' check (char_length(title_am) <= 120),
  summary_en text not null default '' check (char_length(summary_en) <= 300),
  summary_am text not null default '' check (char_length(summary_am) <= 300),
  description_en text not null default '' check (char_length(description_en) <= 3000),
  description_am text not null default '' check (char_length(description_am) <= 3000),
  fabric_en text not null default '' check (char_length(fabric_en) <= 600),
  fabric_am text not null default '' check (char_length(fabric_am) <= 600),
  craftsmanship_en text not null default '' check (char_length(craftsmanship_en) <= 1200),
  craftsmanship_am text not null default '' check (char_length(craftsmanship_am) <= 1200),
  image_url text not null default '' check (char_length(image_url) <= 2000),
  price_from numeric(12,2) check (price_from is null or price_from >= 0),
  lead_time_weeks int check (lead_time_weeks is null or lead_time_weeks between 0 and 104),
  is_featured boolean not null default false,
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger designs_touch before update on public.designs for each row execute function public.touch_updated_at();
grant select on public.designs to anon, authenticated;
grant insert, update, delete on public.designs to authenticated;
grant all on public.designs to service_role;
alter table public.designs enable row level security;
create policy "Anyone views published designs" on public.designs for select to anon, authenticated using (is_published or public.has_role(auth.uid(), 'admin'));
create policy "Admins manage designs" on public.designs for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- services (also birthday packages)
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  kind text not null default 'service' check (kind in ('service', 'birthday_package')),
  name_en text not null check (char_length(name_en) between 1 and 100),
  name_am text not null default '' check (char_length(name_am) <= 100),
  description_en text not null default '' check (char_length(description_en) <= 1200),
  description_am text not null default '' check (char_length(description_am) <= 1200),
  duration_minutes int not null default 60 check (duration_minutes between 15 and 480),
  price_from numeric(12,2) check (price_from is null or price_from >= 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.services to anon, authenticated;
grant insert, update, delete on public.services to authenticated;
grant all on public.services to service_role;
alter table public.services enable row level security;
create policy "Anyone views active services" on public.services for select to anon, authenticated using (is_active or public.has_role(auth.uid(), 'admin'));
create policy "Admins manage services" on public.services for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- testimonials
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_name text not null check (char_length(client_name) between 1 and 100),
  context_en text not null default '' check (char_length(context_en) <= 120),
  context_am text not null default '' check (char_length(context_am) <= 120),
  quote_en text not null check (char_length(quote_en) between 1 and 800),
  quote_am text not null default '' check (char_length(quote_am) <= 800),
  rating int not null default 5 check (rating between 1 and 5),
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.testimonials to anon, authenticated;
grant insert, update, delete on public.testimonials to authenticated;
grant all on public.testimonials to service_role;
alter table public.testimonials enable row level security;
create policy "Anyone views published testimonials" on public.testimonials for select to anon, authenticated using (is_published or public.has_role(auth.uid(), 'admin'));
create policy "Admins manage testimonials" on public.testimonials for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- gallery
create table public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  image_url text not null check (char_length(image_url) between 1 and 2000),
  caption_en text not null default '' check (char_length(caption_en) <= 200),
  caption_am text not null default '' check (char_length(caption_am) <= 200),
  category text not null default 'atelier' check (category in ('bridal', 'cultural', 'evening', 'menswear', 'celebration', 'atelier', 'runway')),
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.gallery_images to anon, authenticated;
grant insert, update, delete on public.gallery_images to authenticated;
grant all on public.gallery_images to service_role;
alter table public.gallery_images enable row level security;
create policy "Anyone views published gallery" on public.gallery_images for select to anon, authenticated using (is_published or public.has_role(auth.uid(), 'admin'));
create policy "Admins manage gallery" on public.gallery_images for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- settings
create table public.website_settings (
  key text primary key check (key ~ '^[a-z_]{2,40}$'),
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create trigger settings_touch before update on public.website_settings for each row execute function public.touch_updated_at();
grant select on public.website_settings to anon, authenticated;
grant insert, update, delete on public.website_settings to authenticated;
grant all on public.website_settings to service_role;
alter table public.website_settings enable row level security;
create policy "Anyone views settings" on public.website_settings for select to anon, authenticated using (true);
create policy "Admins manage settings" on public.website_settings for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- appointments
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  booking_type text not null default 'consultation' check (booking_type in ('consultation', 'birthday')),
  service_id uuid references public.services(id) on delete set null,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) <= 255 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null check (char_length(phone) between 6 and 40),
  appointment_date date not null,
  appointment_time text not null check (appointment_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  notes text not null default '' check (char_length(notes) <= 2000),
  measurements text not null default '' check (char_length(measurements) <= 2000),
  recipient_name text not null default '' check (char_length(recipient_name) <= 120),
  celebration_date date,
  keep_surprise boolean not null default false,
  budget text not null default '' check (char_length(budget) <= 60),
  language text not null default 'en' check (language in ('en', 'am')),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  admin_notes text not null default '' check (char_length(admin_notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index appointments_slot_unique on public.appointments (appointment_date, appointment_time) where status <> 'cancelled';
create trigger appointments_touch before update on public.appointments for each row execute function public.touch_updated_at();
grant insert on public.appointments to anon, authenticated;
grant select, update, delete on public.appointments to authenticated;
grant all on public.appointments to service_role;
alter table public.appointments enable row level security;
create policy "Anyone requests an appointment" on public.appointments for insert to anon, authenticated with check (status = 'pending' and admin_notes = '');
create policy "Admins view appointments" on public.appointments for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins update appointments" on public.appointments for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete appointments" on public.appointments for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

create or replace function public.validate_appointment()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  cfg jsonb;
begin
  if new.appointment_date < (now() at time zone 'Africa/Addis_Ababa')::date then
    raise exception 'appointment_in_past';
  end if;
  select value into cfg from public.website_settings where key = 'booking';
  if cfg is not null then
    if cfg ? 'closed_weekdays' and (cfg->'closed_weekdays') @> to_jsonb(extract(dow from new.appointment_date)::int) then
      raise exception 'atelier_closed';
    end if;
    if cfg ? 'slots' and jsonb_array_length(cfg->'slots') > 0 and not ((cfg->'slots') @> to_jsonb(new.appointment_time)) then
      raise exception 'invalid_slot';
    end if;
    if cfg ? 'max_days_ahead' and new.appointment_date > (now() at time zone 'Africa/Addis_Ababa')::date + (cfg->>'max_days_ahead')::int then
      raise exception 'too_far_ahead';
    end if;
  end if;
  return new;
end;
$$;
create trigger appointments_validate before insert on public.appointments for each row execute function public.validate_appointment();

create or replace function public.get_booked_slots(_date date)
returns setof text language sql stable security definer set search_path = public as $$
  select appointment_time from public.appointments where appointment_date = _date and status <> 'cancelled'
$$;
grant execute on function public.get_booked_slots(date) to anon, authenticated;

-- inquiries
create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) <= 255 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null default '' check (char_length(phone) <= 40),
  subject text not null default '' check (char_length(subject) <= 160),
  message text not null check (char_length(message) between 5 and 3000),
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now()
);
grant insert on public.inquiries to anon, authenticated;
grant select, update, delete on public.inquiries to authenticated;
grant all on public.inquiries to service_role;
alter table public.inquiries enable row level security;
create policy "Anyone sends an inquiry" on public.inquiries for insert to anon, authenticated with check (status = 'new');
create policy "Admins view inquiries" on public.inquiries for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins update inquiries" on public.inquiries for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete inquiries" on public.inquiries for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- storage policies
create policy "Admins read design images" on storage.objects for select to authenticated using (bucket_id = 'design-images' and public.has_role(auth.uid(), 'admin'));
create policy "Admins upload design images" on storage.objects for insert to authenticated with check (bucket_id = 'design-images' and public.has_role(auth.uid(), 'admin'));
create policy "Admins update design images" on storage.objects for update to authenticated using (bucket_id = 'design-images' and public.has_role(auth.uid(), 'admin'));
create policy "Admins delete design images" on storage.objects for delete to authenticated using (bucket_id = 'design-images' and public.has_role(auth.uid(), 'admin'));

-- seed: settings
insert into public.website_settings (key, value) values
('contact', '{"address_en":"Bole Road, near Edna Mall, Addis Ababa, Ethiopia","address_am":"ቦሌ መንገድ፣ ኤድና ሞል አጠገብ፣ አዲስ አበባ፣ ኢትዮጵያ","phone":"+251 911 234 567","email":"atelier@sartisfashion.com","hours_en":"Monday – Saturday · 9:30 am – 7:00 pm","hours_am":"ሰኞ – ቅዳሜ · ከጠዋቱ 3:30 – ምሽቱ 1:00","map_query":"Edna Mall, Bole, Addis Ababa"}'),
('social', '{"instagram":"https://instagram.com/sartisfashion","tiktok":"https://tiktok.com/@sartisfashion","telegram":"https://t.me/sartisfashion","facebook":"https://facebook.com/sartisfashion"}'),
('booking', '{"slots":["10:00","11:30","13:30","15:00","16:30"],"closed_weekdays":[0],"max_days_ahead":90}');

-- seed: categories
insert into public.categories (slug, name_en, name_am, description_en, description_am, sort_order) values
('bridal', 'Bridal Couture', 'የሙሽራ ኮቱር', 'Gowns and veils for the most important walk of your life.', 'በሕይወትዎ ውስጥ ላለው ታላቅ ቀን የተዘጋጁ የሙሽራ ቀሚሶችና መሸፈኛዎች።', 1),
('cultural', 'Cultural Attire', 'ባህላዊ አልባሳት', 'Habesha kemis and netela, woven and embroidered by hand.', 'በእጅ የተሸመኑና የተጠለፉ የሀበሻ ቀሚሶችና ነጠላዎች።', 2),
('evening', 'Evening & Gala', 'የምሽት ልብሶች', 'Sculpted silhouettes for galas, premieres and receptions.', 'ለጋላ፣ ለግብዣና ለልዩ ምሽቶች የተቀረጹ ልብሶች።', 3),
('menswear', 'Menswear', 'የወንዶች አልባሳት', 'Tailored suits and ceremonial wear with tibeb detail.', 'የጥበብ ጌጥ ያላቸው ልክ የተሰፉ ሱፎችና የክብር አልባሳት።', 4),
('celebration', 'Celebration', 'የበዓል ልብሶች', 'Birthday, engagement and milestone looks made to delight.', 'ለልደት፣ ለቀለበት እና ለልዩ ቀናት የሚሆኑ አስደሳች ልብሶች።', 5);

-- seed: designs
insert into public.designs (slug, category_id, title_en, title_am, summary_en, summary_am, description_en, description_am, fabric_en, fabric_am, craftsmanship_en, craftsmanship_am, image_url, price_from, lead_time_weeks, is_featured, sort_order) values
('tsehay-bridal-gown', (select id from public.categories where slug='bridal'), 'Tsehay Bridal Gown', 'ፀሐይ የሙሽራ ቀሚስ',
 'An ivory silk gown that carries the habesha kemis into couture.', 'የሀበሻ ቀሚስን ወደ ኮቱር ደረጃ ያሸጋገረ የዝሆን ጥርስ ቀለም ያለው የሐር ቀሚስ።',
 'Tsehay — "sun" — is our signature bridal silhouette. A square neckline and fitted bodice open into a full skirt of washed silk, finished with a cathedral veil bordered in hand-stitched tibeb. Every gown is drafted to the bride''s own measurements across three fittings.',
 'ፀሐይ የእኛ መለያ የሙሽራ ቀሚስ ነው። አራት ማዕዘን አንገትና ልክ የሆነ ደረት ወደ ሰፊ የሐር ቀሚስ ይከፈታል፤ ረጅሙ መሸፈኛ በእጅ በተጠለፈ ጥበብ ያጌጠ ነው። እያንዳንዱ ቀሚስ በሦስት ልኬቶች ለሙሽሪት ብቻ ተብሎ ይሰፋል።',
 'Washed silk mikado, silk tulle veil, 24k gold-wrapped thread.', 'የታጠበ የሐር ሚካዶ፣ የሐር ቱል መሸፈኛ፣ በ24 ካራት ወርቅ የተጠቀለለ ክር።',
 'Around 180 hours of hand embroidery. Tibeb motifs are drawn freehand and stitched by our master embroiderers in Addis Ababa.', 'ወደ 180 ሰዓት የሚጠጋ የእጅ ጥልፍ። የጥበብ ንድፎቹ በእጅ ተስለው በአዲስ አበባ በሚገኙ ዋና ጠላፊዎቻችን ይሰፋሉ።',
 '/__l5e/assets-v1/2d344a57-edc0-4a45-81e8-8d88d5bc428a/sartis-design-bridal.jpg', 85000, 12, true, 1),
('meskel-rose-kemis', (select id from public.categories where slug='cultural'), 'Meskel Rose Kemis', 'መስቀል ሮዝ ቀሚስ',
 'Soft rose shemma with a fine gold border at hem and sleeve.', 'በጫፉና በእጅጌው ላይ ቀጭን የወርቅ ጥበብ ያለው ለስላሳ ሮዝ ሸማ።',
 'A modern habesha kemis cut in a relaxed, flowing line. The rose-dyed shemma is woven on traditional looms, and the narrow tibeb band is kept deliberately quiet so the colour can speak.',
 'ዘመናዊ የሀበሻ ቀሚስ በቀላልና በሚፈስ ቅርጽ የተሰፋ። ሮዝ ቀለም የተነከረው ሸማ በባህላዊ ሸማኔ ይሸመናል፤ ቀጭኑ ጥበብ ቀለሙ ጎልቶ እንዲታይ በጥንቃቄ ተመርጧል።',
 'Hand-loomed cotton shemma, plant-dyed; metallic thread tibeb.', 'በእጅ የተሸመነ የጥጥ ሸማ በተፈጥሮ ቀለም የተነከረ፤ የብረታማ ክር ጥበብ።',
 'Woven by a family of weavers in Shiro Meda; finished and fitted in our atelier.', 'በሽሮ ሜዳ ባሉ የሸማኔ ቤተሰቦች ተሸምኖ በስቱዲዮአችን ይጠናቀቃል።',
 '/__l5e/assets-v1/a537d296-36b8-45f7-8185-06c9838a8d93/sartis-design-rose-kemis.jpg', 18000, 4, true, 2),
('leyu-evening-cape-gown', (select id from public.categories where slug='evening'), 'Leyu Evening Cape Gown', 'ልዩ የምሽት ቀሚስ',
 'Charcoal column gown with a sweeping gold-embroidered cape.', 'የወርቅ ጥልፍ ያለው ረጅም ካባ የተያያዘበት ጥቁር ግራጫ የምሽት ቀሚስ።',
 'Leyu — "special" — pairs a fitted charcoal column with a single-shoulder cape. The cape is hand-embroidered with a floral tibeb that climbs from hem to collar.',
 'ልዩ ጠባብ ጥቁር ግራጫ ቀሚስን ከአንድ ትከሻ ካባ ጋር ያጣምራል። ካባው ከጫፍ እስከ አንገት በሚወጣ የአበባ ጥበብ በእጅ ተጠልፏል።',
 'Crushed silk velvet, silk organza cape, gold metallic embroidery.', 'የተጨማደደ የሐር ቬልቬት፣ የሐር ኦርጋንዛ ካባ፣ የወርቅ ጥልፍ።',
 'The cape alone takes three weeks of embroidery and is lined so it falls cleanly from the shoulder.', 'ካባው ብቻ የሦስት ሳምንት ጥልፍ ይወስዳል፤ ከትከሻው በንጽሕና እንዲወርድ ተሸፍኗል።',
 '/__l5e/assets-v1/890bc34e-6ae2-4992-88ae-98b0ca62e66a/sartis-design-evening.jpg', 65000, 8, true, 3),
('addis-ivory-suit', (select id from public.categories where slug='menswear'), 'Addis Ivory Suit', 'አዲስ የዝሆን ጥርስ ሱፍ',
 'A bespoke ivory suit with tibeb lapels and a woven gabi.', 'የጥበብ ጌጥ ያለው ኮላር ያለውና በጋቢ የሚታጀብ ልክ የተሰፋ ሱፍ።',
 'Cut on a soft-shouldered block for warm ceremonies, the Addis suit carries embroidered lapels and is offered with a matching hand-woven gabi for weddings and holidays.',
 'ለሞቃት ሥነ-ሥርዓቶች በለስላሳ ትከሻ የተቆረጠ ሲሆን የተጠለፈ ኮላር አለው፤ ለሠርግና ለበዓል ከሚስማማ በእጅ የተሸመነ ጋቢ ጋር ይቀርባል።',
 'Linen-silk blend, half-canvas construction, cotton gabi.', 'የበፍታና የሐር ድብልቅ፣ ግማሽ ካንቫስ አሰፋፍ፣ የጥጥ ጋቢ።',
 'Two fittings; lapel embroidery is stitched before the jacket is assembled.', 'ሁለት ልኬቶች፤ የኮላሩ ጥልፍ ኮቱ ከመገጣጠሙ በፊት ይሰፋል።',
 '/__l5e/assets-v1/51d73fea-0151-4913-88e8-d70be354dc64/sartis-design-menswear.jpg', 42000, 6, true, 4),
('fikir-couple-ensemble', (select id from public.categories where slug='bridal'), 'Fikir Couple Ensemble', 'ፍቅር የጥንዶች አልባሳት',
 'Coordinated wedding attire for bride and groom in ivory and gold.', 'ለሙሽራና ለሙሽሪት የተቀናጀ የዝሆን ጥርስና የወርቅ የሠርግ አልባሳት።',
 'Fikir — "love" — is designed as one story told in two garments: a full kemis with a broad gold tibeb and a ceremonial tunic and cape for the groom, embroidered with the same motif.',
 'ፍቅር በሁለት ልብሶች የሚነገር አንድ ታሪክ ነው፤ ሰፊ የወርቅ ጥበብ ያለው ቀሚስና ለሙሽራው በተመሳሳይ ንድፍ የተጠለፈ የክብር ልብስና ካባ።',
 'Shemma cotton, silk satin cape, gold-wrapped thread.', 'የሸማ ጥጥ፣ የሐር ሳቲን ካባ፣ በወርቅ የተጠቀለለ ክር።',
 'Both pieces share one hand-drawn motif, adjusted to each wearer.', 'ሁለቱም ልብሶች አንድ በእጅ የተሳለ ንድፍ ይጋራሉ፤ ለእያንዳንዱ ለባሽ ይስተካከላል።',
 '/__l5e/assets-v1/43e4a08a-5412-42de-bd22-c90b54c27d90/sartis-design-couple.jpg', 120000, 14, false, 5),
('shemma-heritage-kemis', (select id from public.categories where slug='cultural'), 'Shemma Heritage Kemis', 'የሸማ ቅርስ ቀሚስ',
 'Classic white kemis with a full-length tibeb panel and netela.', 'ሙሉ ርዝመት ጥበብ ያለው ባህላዊ ነጭ ቀሚስና ነጠላ።',
 'Our tribute to the kemis our grandmothers wore: gauzy white shemma, a wide central tibeb in gold, charcoal and rose, and a matching netela finished with hand-knotted fringe.',
 'አያቶቻችን ለለበሱት ቀሚስ ያለን ክብር፤ ቀጭን ነጭ ሸማ፣ በወርቅ፣ በጥቁር ግራጫና በሮዝ የተሠራ ሰፊ ጥበብ፣ እና በእጅ የታሰረ ዘርፍ ያለው ነጠላ።',
 'Hand-loomed shemma, cotton and metallic tibeb.', 'በእጅ የተሸመነ ሸማ፣ የጥጥና የብረታማ ክር ጥበብ።',
 'The central panel is woven as one piece — no seams interrupt the pattern.', 'መካከለኛው ጥበብ በአንድ ቁራጭ ይሸመናል፤ ንድፉን የሚያቋርጥ ስፌት የለውም።',
 '/__l5e/assets-v1/2f03fa0e-1a9e-4317-9e1c-6378fb6379af/sartis-design-classic-kemis.jpg', 24000, 5, false, 6),
('golden-celebration-gown', (select id from public.categories where slug='celebration'), 'Golden Celebration Gown', 'ወርቃማ የበዓል ቀሚስ',
 'Champagne satin and rose tulle for a birthday to remember.', 'ለማይረሳ ልደት የሻምፓኝ ሳቲንና የሮዝ ቱል ቀሚስ።',
 'An off-shoulder champagne gown with tulle sleeves and climbing floral appliqué — designed for birthdays, engagements and every milestone worth dressing up for.',
 'ከትከሻ የወረደ የሻምፓኝ ቀሚስ ከቱል እጅጌዎችና ከአበባ ጌጦች ጋር፤ ለልደት፣ ለቀለበትና ለማንኛውም ልዩ ቀን የተዘጋጀ።',
 'Duchess satin, silk tulle, hand-placed floral appliqué.', 'ዱቼስ ሳቲን፣ የሐር ቱል፣ በእጅ የተቀመጡ የአበባ ጌጦች።',
 'Each flower is cut, shaded and placed by hand during the final fitting.', 'እያንዳንዱ አበባ በመጨረሻው ልኬት ወቅት በእጅ ተቆርጦ ይቀመጣል።',
 '/__l5e/assets-v1/6dead7fe-384e-490e-965f-cd8ec4d27a9e/sartis-design-birthday.jpg', 38000, 4, false, 7);

-- seed: services
insert into public.services (slug, kind, name_en, name_am, description_en, description_am, duration_minutes, price_from, sort_order) values
('bespoke-tailoring', 'service', 'Bespoke Tailoring', 'ልክ የተሰፋ ልብስ', 'A garment drafted from your measurements and made over two to three fittings — for women and men.', 'በልኬትዎ ተቀርጾ በሁለት ወይም በሦስት ልኬቶች የሚሰፋ ልብስ — ለሴቶችም ለወንዶችም።', 60, 15000, 1),
('bridal-couture', 'service', 'Bridal Couture', 'የሙሽራ ኮቱር', 'Your gown, veil and second-day kemis, designed together from first sketch to final fitting.', 'ቀሚስዎ፣ መሸፈኛዎና የሁለተኛ ቀን ቀሚስዎ ከመጀመሪያ ንድፍ እስከ መጨረሻ ልኬት በአንድ ላይ ይዘጋጃሉ።', 90, 85000, 2),
('cultural-attire', 'service', 'Cultural Attire', 'ባህላዊ አልባሳት', 'Habesha kemis, netela and gabi, woven on traditional looms and finished in our atelier.', 'በባህላዊ ሸማኔ ተሸምነው በስቱዲዮአችን የሚጠናቀቁ የሀበሻ ቀሚስ፣ ነጠላና ጋቢ።', 60, 12000, 3),
('fashion-consulting', 'service', 'Fashion Consulting', 'የፋሽን ምክር', 'Wardrobe edits, event styling and fabric guidance with our designer.', 'ከዲዛይነራችን ጋር የልብስ ምርጫ፣ የዝግጅት ስታይሊንግና የጨርቅ ምክር።', 45, 3500, 4),
('celebration-outfit', 'birthday_package', 'Celebration Outfit', 'የበዓል ልብስ', 'One made-to-measure outfit for the birthday person, ready in time for the day.', 'ለልደቱ ባለቤት በልኩ የሚሰፋ አንድ ልብስ፣ ለቀኑ በሰዓቱ የሚደርስ።', 60, 18000, 10),
('surprise-styling-gift', 'birthday_package', 'Surprise Styling Gift', 'የስጦታ ስታይሊንግ', 'A gift-boxed styling session and accessory edit — we contact you, never the recipient.', 'በስጦታ ሳጥን የሚቀርብ የስታይሊንግ ቀጠሮና የጌጣጌጥ ምርጫ — የምናገኘው እርስዎን ብቻ ነው።', 45, 6500, 11),
('bespoke-birthday-package', 'birthday_package', 'Bespoke Birthday Package', 'ሙሉ የልደት ፓኬጅ', 'Outfit, styling, gift wrapping and delivery on the day — the full surprise, handled by us.', 'ልብስ፣ ስታይሊንግ፣ የስጦታ አጠቃለልና በቀኑ ማድረስ — ሙሉው ድንገተኛ ስጦታ በእኛ ይዘጋጃል።', 90, 45000, 12);

-- seed: testimonials
insert into public.testimonials (client_name, context_en, context_am, quote_en, quote_am, rating, sort_order) values
('Hanna T.', 'Bride, 2025', 'ሙሽሪት፣ 2017 ዓ.ም.', 'Sarti listened to every story I told her about my grandmother and stitched it into my veil. I have never felt more like myself.', 'ስለ አያቴ የነገርኳትን እያንዳንዱን ታሪክ አዳምጣ በመሸፈኛዬ ላይ ጠለፈችው። እንደዚያ ቀን ራሴን ሆኜ አላውቅም።', 5, 1),
('Meron & Dawit', 'Wedding couple', 'ተጋቢዎች', 'Our matching attire was the talk of the wedding. The fittings were calm, precise and honestly fun.', 'የተቀናጀው አልባሳችን የሠርጉ መነጋገሪያ ነበር። ልኬቶቹ የተረጋጉ፣ ትክክለኛና በእውነትም አስደሳች ነበሩ።', 5, 2),
('Selam G.', 'Birthday surprise for her sister', 'ለእህቷ የልደት ስጦታ', 'I booked the birthday package in secret. The gown arrived boxed with a handwritten card — my sister cried.', 'የልደት ፓኬጁን በሚስጥር ያዝኩ። ቀሚሱ በእጅ በተጻፈ ካርድ በሳጥን ደረሰ — እህቴ አለቀሰች።', 5, 3),
('Yonas A.', 'Bespoke suit', 'ልክ የተሰፋ ሱፍ', 'The best-fitting suit I own, with a touch of tibeb that people ask about every time.', 'ካሉኝ ሱፎች ሁሉ በልኬ የተሰፋው ይህ ነው፤ ሰዎች ሁልጊዜ የሚጠይቁት ትንሽ ጥበብ አለው።', 5, 4);

-- seed: gallery
insert into public.gallery_images (image_url, caption_en, caption_am, category, sort_order) values
('/__l5e/assets-v1/c515db72-aca8-4c9a-82a6-6a1d1c56e926/sartis-hero.jpg', 'Ivory kemis with gold tibeb and netela', 'የወርቅ ጥበብ ያለው ቀሚስና ነጠላ', 'cultural', 1),
('/__l5e/assets-v1/2d344a57-edc0-4a45-81e8-8d88d5bc428a/sartis-design-bridal.jpg', 'Tsehay bridal gown', 'ፀሐይ የሙሽራ ቀሚስ', 'bridal', 2),
('/__l5e/assets-v1/77b8bed6-62ed-4a13-9007-61922a8c5880/sartis-gallery-runway.jpg', 'Addis couture show, finale', 'የአዲስ ኮቱር ትርዒት፣ መዝጊያ', 'runway', 3),
('/__l5e/assets-v1/8d9d9666-25bd-4289-be94-91299dacb033/sartis-craft.jpg', 'Hand-stitching tibeb in gold thread', 'በወርቅ ክር ጥበብ መጥለፍ', 'atelier', 4),
('/__l5e/assets-v1/890bc34e-6ae2-4992-88ae-98b0ca62e66a/sartis-design-evening.jpg', 'Leyu evening cape gown', 'ልዩ የምሽት ቀሚስ', 'evening', 5),
('/__l5e/assets-v1/43e4a08a-5412-42de-bd22-c90b54c27d90/sartis-design-couple.jpg', 'Fikir couple ensemble', 'ፍቅር የጥንዶች አልባሳት', 'bridal', 6),
('/__l5e/assets-v1/605ca23c-29ba-479e-abc7-34ff6426439d/sartis-gallery-fitting.jpg', 'Final fitting in the atelier', 'በስቱዲዮው የመጨረሻ ልኬት', 'atelier', 7),
('/__l5e/assets-v1/51d73fea-0151-4913-88e8-d70be354dc64/sartis-design-menswear.jpg', 'Addis ivory suit with gabi', 'አዲስ ሱፍ ከጋቢ ጋር', 'menswear', 8),
('/__l5e/assets-v1/a537d296-36b8-45f7-8185-06c9838a8d93/sartis-design-rose-kemis.jpg', 'Meskel rose kemis', 'መስቀል ሮዝ ቀሚስ', 'cultural', 9),
('/__l5e/assets-v1/6dead7fe-384e-490e-965f-cd8ec4d27a9e/sartis-design-birthday.jpg', 'Golden celebration gown', 'ወርቃማ የበዓል ቀሚስ', 'celebration', 10),
('/__l5e/assets-v1/c162f9e3-efcd-4591-889a-fd766c3275fa/sartis-gallery-fabrics.jpg', 'Shemma, silk and chiffon from our fabric library', 'ከጨርቅ ክምችታችን፦ ሸማ፣ ሐርና ሺፎን', 'atelier', 11),
('/__l5e/assets-v1/2f03fa0e-1a9e-4317-9e1c-6378fb6379af/sartis-design-classic-kemis.jpg', 'Shemma heritage kemis', 'የሸማ ቅርስ ቀሚስ', 'cultural', 12),
('/__l5e/assets-v1/41cd5b56-6261-4041-a7b3-aca703d587af/sartis-birthday-gift.jpg', 'A birthday surprise, boxed and ready', 'የተዘጋጀ የልደት ስጦታ', 'celebration', 13);
