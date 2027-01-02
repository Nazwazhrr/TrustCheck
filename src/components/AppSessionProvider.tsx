"use client";

import { createContext, useContext, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  useTrustCheckSession,
  type AuthUserSummary,
  type EffectiveRole,
  type UseTrustCheckSessionReturn,
} from "@/hooks/useTrustCheckSession";
import { TrustCheckNavbar } from "@/components/TrustCheckNavbar";

export type { AuthUserSummary, EffectiveRole, UseTrustCheckSessionReturn };

const AppSessionContext = createContext<UseTrustCheckSessionReturn | null>(null);

export function useAppSession(): UseTrustCheckSessionReturn {
  const ctx = useContext(AppSessionContext);
  if (!ctx) {
    throw new Error("useAppSession must be used inside AppSessionProvider");
  }
  return ctx;
}

export function AppSessionProvider({ children }: { children: ReactNode }) {
  const session = useTrustCheckSession();
  const pathname = usePathname();
  const hideGlobalNavbar = pathname === "/v1" || pathname === "/v2";

  return (
    <AppSessionContext.Provider value={session}>
      {!hideGlobalNavbar && (
        <TrustCheckNavbar
          demoRole={session.demoRole}
          onSelectRole={session.selectRole}
          pendingModerationCount={session.pendingModerationCount}
        />
      )}
      {children}
    </AppSessionContext.Provider>
  );
}
