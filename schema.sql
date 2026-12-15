-- Reference only. The app creates these tables automatically on first use.
create table if not exists settings(id int primary key, data jsonb not null default '{}');
create table if not exists counters(key text primary key, n int not null default 0);
create table if not exists exports(id serial primary key, ref text, status text default 'Open', data jsonb not null default '{}', created_at timestamptz default now());
create table if not exists documents(id serial primary key, export_id int references exports(id) on delete cascade, type text not null, number text, data jsonb not null default '{}', created_at timestamptz default now(), unique(export_id,type));
create table if not exists payments(id serial primary key, export_id int references exports(id) on delete cascade, paid_on date, amount numeric not null, rate numeric not null default 1, mode text, reference text, note text);
create table if not exists expenses(id serial primary key, export_id int references exports(id) on delete cascade, spent_on date, category text, amount numeric not null, note text);
