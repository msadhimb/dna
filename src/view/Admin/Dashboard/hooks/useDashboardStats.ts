"use client"

import { useQuery } from "@tanstack/react-query"
import clientApi from "@/services/client"

type DashboardStatsResponse = {
  totalGuests: number
  totalSended: number
  totalCheckedIn: number
  totalComments: number
}

// Ringkasan angka dashboard: tamu, dibagikan, check-in, ucapan.
export const useDashboardStats = () => {
  const query = useQuery<DashboardStatsResponse>({
    queryKey: ["dashboard", "stats"],
    queryFn: () => clientApi({ url: "/dashboard/stats", method: "GET" }),
    staleTime: 15_000,
  })

  return {
    totalGuests: query.data?.totalGuests ?? 0,
    totalSended: query.data?.totalSended ?? 0,
    totalCheckedIn: query.data?.totalCheckedIn ?? 0,
    totalComments: query.data?.totalComments ?? 0,
    isLoading: query.isPending,
  }
}
