// 서버 전용: Supabase 비밀 키로 접속해요. 클라이언트 컴포넌트에서 import 하지 마세요.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key || key === "[SENSITIVE]") throw new Error("Supabase 서버 설정(SUPABASE_URL, SUPABASE_SECRET_KEY)이 없어요.");
    client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client;
}

export interface ClassRow {
  id: string;
  code: string;
  name: string;
  teacher_pw_hash: string;
  failed_count: number;
  locked_until: string | null;
}

export interface StudentRow {
  id: string;
  class_id: string;
  number: number;
  pin_hash: string;
  learned: Record<string, boolean>;
  best: { right: number; total: number } | null;
  failed_count: number;
  locked_until: string | null;
  updated_at: string;
}
