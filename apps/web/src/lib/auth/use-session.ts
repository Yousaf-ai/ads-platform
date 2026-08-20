"use client";

import { useEffect, useState } from "react";
import type { Profile } from "@ads/shared";
import { getBrowserClient } from "@/lib/supabase/client";

interface SessionState {
  profile: Profile | null;
  loading: boolean;
}

/**
 * Lightweight client hook for the current session + profile. Used by UI chrome
 * (header) to decide whether to show Sign in / Dashboard. Server Components
 * should use `getCurrentProfile()` instead.
 */
export function useQueryState(): SessionState {
  const [state, setState] = useState<SessionState>({
    profile: null,
    loading: true,
  });

  useEffect(() => {
    let active = true;
    let supabase: ReturnType<typeof getBrowserClient> | null;
    try {
      supabase = getBrowserClient();
    } catch {
      // Supabase env vars not configured (e.g. marketing-only build).
      // Degrade to signed-out state instead of crashing the page.
      if (active) setState({ profile: null, loading: false });
      return;
    }

    async function load() {
      const {
        data: { user },
      } = await supabase!.auth.getUser();
      if (!user) {
        if (active) setState({ profile: null, loading: false });
        return;
      }
      const { data } = await supabase!
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (active) setState({ profile: (data as Profile | null) ?? null, loading: false });
    }

    load();

    const { data: sub } = supabase!.auth.onAuthStateChange(() => load());
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return state;
}
