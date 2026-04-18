-- playlists テーブル
create table playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  destination text not null,
  mood text not null,
  created_at timestamp with time zone default now()
);

-- tracks テーブル
create table tracks (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references playlists(id) on delete cascade,
  title text not null,
  artist text not null,
  youtube_url text,
  "order" int not null default 0
);

-- RLS 有効化
alter table playlists enable row level security;
alter table tracks enable row level security;

-- playlists ポリシー
create policy "自分のプレイリストのみ参照可"
  on playlists for select
  using (auth.uid() = user_id);

create policy "自分のプレイリストのみ作成可"
  on playlists for insert
  with check (auth.uid() = user_id);

create policy "自分のプレイリストのみ削除可"
  on playlists for delete
  using (auth.uid() = user_id);

-- tracks ポリシー
create policy "自分のプレイリストのtracksのみ参照可"
  on tracks for select
  using (
    playlist_id in (
      select id from playlists where user_id = auth.uid()
    )
  );

create policy "自分のプレイリストにのみtrack追加可"
  on tracks for insert
  with check (
    playlist_id in (
      select id from playlists where user_id = auth.uid()
    )
  );

create policy "自分のプレイリストのtrackのみ削除可"
  on tracks for delete
  using (
    playlist_id in (
      select id from playlists where user_id = auth.uid()
    )
  );
