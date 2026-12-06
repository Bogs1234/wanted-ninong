"use client";

import { useQuery } from "@tanstack/react-query";
import type { MyFamily } from "@/lib/families";
import { createClient } from "@/lib/supabase/client";
import { currentUser } from "@/lib/supabase/session";

export const myFamiliesKey = ["switcher-families"] as const;

/**
 * My own families (approved + waiting) with role line data and news counts (my_families, 0006).
 * Never signs anyone in: no session -> { user: null, families: [] }.
 */
export function useMyFamilies() {
  return useQuery({
    queryKey: myFamiliesKey,
    queryFn: async () => {
      const user = await currentUser();
      if (!user) return { user: null, families: [] as MyFamily[] };
      const { data, error } = await createClient().rpc("my_families");
      if (error) throw error;
      return { user, families: data ?? [] };
    },
  });
}
