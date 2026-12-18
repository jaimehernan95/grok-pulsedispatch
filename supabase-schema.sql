-- Run this in your Supabase SQL Editor
create table if not exists clinic_requests (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  postal_code text not null,
  region_name text not null,
  demographic text not null,
  time_window text not null,
  need_description text not null,
  priority_score integer not null,
  scheduled_slot text not null,
  triage_status text not null,
  coordinator_notes text not null,
  orchestrator_plan text not null,
  reviser_verdict text not null
);

-- Enable Row Level Security (open for hackathon demo)
alter table clinic_requests enable row level security;

create policy "Allow public read" on clinic_requests
  for select using (true);

create policy "Allow public insert" on clinic_requests
  for insert with check (true);
