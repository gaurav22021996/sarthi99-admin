"use client";

import * as React from "react";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { usePathname, useRouter } from "next/navigation";

import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { adminApi, type AdminUser, ApiError } from "@/lib/api-client";

interface AdminAuthContextValue {
  admin: AdminUser | null;
  isLoading: boolean;
  hasRole: (...roles: string[]) => boolean;
  setAdminUser: (admin: AdminUser | null) => void;
  refreshAdmin: () => Promise<void>;
  logout: () => Promise<void>;
}

const AdminAuthContext = React.createContext<AdminAuthContextValue>({
  admin: null,
  isLoading: true,
  hasRole: () => false,
  setAdminUser: () => {},
  refreshAdmin: async () => {},
  logout: async () => {},
});

export function useAdminAuth() {
  return React.useContext(AdminAuthContext);
}

const PUBLIC_PATHS = ["/login"];

function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: admin, isLoading, error } = useQuery({
    queryKey: ["admin", "me"],
    queryFn: () => adminApi.me(),
    retry: (count, err) => {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        return false;
      }
      return count < 1;
    },
    staleTime: 60_000,
  });

  React.useEffect(() => {
    if (isLoading) return;
    const isPublic = PUBLIC_PATHS.includes(pathname);

    if (!admin || error) {
      if (!isPublic) {
        router.replace("/login");
      }
      return;
    }

    if (admin.must_change_password && pathname !== "/change-password") {
      router.replace("/change-password");
      return;
    }

    if (!admin.must_change_password && isPublic) {
      router.replace("/");
    }
  }, [admin, error, isLoading, pathname, router]);

  const hasRole = React.useCallback(
    (...roles: string[]) => {
      if (!admin) return false;
      return roles.includes(admin.role);
    },
    [admin]
  );

  const setAdminUser = React.useCallback(
    (nextAdmin: AdminUser | null) => {
      queryClient.setQueryData(["admin", "me"], nextAdmin);
    },
    [queryClient]
  );

  const refreshAdmin = React.useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "me"] });
  }, [queryClient]);

  const logout = React.useCallback(async () => {
    try {
      await adminApi.logout();
    } finally {
      queryClient.clear();
      router.replace("/login");
    }
  }, [queryClient, router]);

  return (
    <AdminAuthContext.Provider
      value={{
        admin: admin ?? null,
        isLoading,
        hasRole,
        setAdminUser,
        refreshAdmin,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster>
            <AdminAuthGate>{children}</AdminAuthGate>
          </Toaster>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
