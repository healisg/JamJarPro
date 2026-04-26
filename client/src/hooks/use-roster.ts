import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";

interface SharedHubStatus {
  hasManager: boolean;
  managerCount: number;
}

export function useIsRosterArtist() {
  const { user } = useAuth();
  const enabled = !!user && user.subscriptionTier !== 'manager';
  const { data, isLoading } = useQuery<SharedHubStatus>({
    queryKey: ['/api/shared-hub/status'],
    enabled,
    staleTime: 60_000,
  });
  return {
    isRosterArtist: enabled && !!data?.hasManager,
    isLoading,
  };
}
