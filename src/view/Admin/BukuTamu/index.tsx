"use client"

import React, { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Camera, PencilLine, UsersRound, UserCheck } from "lucide-react"
import { guestFromList } from "@/helper/guestFormList"
import clientApi from "@/services/client"
import AdminPageHeader from "@/components/AdminPageHeader"
import AdminSegmentedControl from "@/components/AdminSegmentedControl"
import AdminStatCard from "@/components/AdminStatCard"
import { CheckedInPanel } from "./components/CheckedInPanel"
import { ManualCheckInForm } from "./components/ManualCheckInForm"
import { ScannedGuestCard } from "./components/ScannedGuestCard"
import { ScannerPanel } from "./components/ScannerPanel"
import { useCheckedInList } from "./hooks/useCheckedInList"
import { useQrScanner } from "./hooks/useQrScanner"
import { parseGuestId } from "./utils"
import { useCountdown } from "@/hooks/useCountDown"

type Mode = "scan" | "manual"

const BukuTamu = () => {
  const [mode, setMode] = useState<Mode>("scan")
  const [scannedGuest, setScannedGuest] = useState<any | null>(null)
  const [isFetchingGuest, setIsFetchingGuest] = useState(false)

  const { isUnduhPeriod } = useCountdown()

  const queryClient = useQueryClient()
  const checkedIn = useCheckedInList()
  const eventLabel = isUnduhPeriod ? "Ngunduh • 26 Des" : "Mantu • 12 Des"
  const activeEvent = isUnduhPeriod ? "unduh" : "mantu"

  const scanner = useQrScanner({
    enabled: mode === "scan",
    onScan: (text) => void handleScan(text),
  })

  async function loadGuest(guestId: string | number, qrEvent?: unknown) {
    setIsFetchingGuest(true)
    try {
      const res = await clientApi({ url: `/guests/${guestId}`, method: "GET" })
      const guest = res?.data ?? res
      setScannedGuest({ ...guest, _qrEvent: qrEvent })
    } catch (err: any) {
      toast?.error?.(
        err?.response?.data?.error || "Tamu tidak ditemukan, coba lagi"
      )
      scanner.unlock()
    } finally {
      setIsFetchingGuest(false)
    }
  }

  async function handleScan(decodedText: string) {
    const { guestId, event: qrEvent } = parseGuestId(decodedText)
    if (!guestId) {
      toast?.error?.("QR tidak valid")
      scanner.unlock()
      return
    }
    await loadGuest(guestId, qrEvent)
  }

  const handleScanAgain = () => {
    setScannedGuest(null)
  }

  const handleModeChange = (next: Mode) => {
    setScannedGuest(null)
    setMode(next)
  }

  const { mutate: checkInScanned, isPending: isCheckingIn } = useMutation({
    mutationFn: async (partySize?: number) => {
      const g = scannedGuest
      if (!g) throw new Error("Tamu belum dipilih")

      await clientApi({
        url: `/guests/${g.id}`,
        method: "PATCH",
        data: { guest_total: Number(partySize) },
      })

      const eventToSend = g._qrEvent ?? activeEvent
      return clientApi({
        url: `/guests/${g.id}/buku-tamu`,
        method: "PATCH",
        data: { event: eventToSend },
      })
    },
    onSuccess: (res: any) => {
      const name =
        res?.data?.full_name ?? res?.full_name ?? scannedGuest?.full_name ?? ""
      const total =
        Number(
          res?.data?.guest_total ??
            res?.guest_total ??
            scannedGuest?.guest_total
        ) || 0
      toast?.success?.(
        `Silakan masuk${name ? `, ${name}` : ""}${total ? ` (${total} orang)` : ""}`
      )
      queryClient.invalidateQueries({ queryKey: ["guests", "checked-in"] })
      queryClient.invalidateQueries({ queryKey: ["guests"] })
      handleScanAgain()
    },
    onError: (err: any) => {
      toast?.error?.(
        err?.response?.data?.error || err?.message || "Gagal menyimpan data"
      )
    },
  })

  const scannedFrom =
    guestFromList.find((x) => x.id === scannedGuest?.guest_from)?.name ??
    (scannedGuest?.guest_from ? String(scannedGuest.guest_from) : "-")

  return (
    <div className="w-full max-w-full space-y-6 font-manrope">
      <AdminPageHeader
        title="Buku Tamu"
        description={`Arahkan kamera ke QR undangan untuk mencatat kedatangan, atau cari nama secara manual. Mode check-in otomatis: ${eventLabel}.`}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <span className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-book-ornament/40 bg-book-ornament/10 px-3 text-sm font-semibold text-book-ornament dark:text-book-cover-title">
              {eventLabel}
            </span>
            <AdminSegmentedControl<Mode>
              value={mode}
              onChange={handleModeChange}
              options={[
                {
                  value: "scan",
                  label: "Scan QR",
                  icon: <Camera className="size-4" />,
                },
                {
                  value: "manual",
                  label: "Cari Manual",
                  icon: <PencilLine className="size-4" />,
                },
              ]}
            />
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
        <AdminStatCard
          icon={<UsersRound className="size-5" />}
          label="Undangan Hadir"
          value={(checkedIn.totalGuests ?? 0).toLocaleString("id-ID")}
          hint={`Check-in ${isUnduhPeriod ? "ngunduh mantu" : "mantu"}`}
        />
        <AdminStatCard
          icon={<UserCheck className="size-5" />}
          label="Jiwa Hadir"
          value={(checkedIn.totalPeople ?? 0).toLocaleString("id-ID")}
          hint={`Orang masuk ${isUnduhPeriod ? "ngunduh mantu" : "mantu"}`}
          accent="#16a34a"
        />
      </div>

      <div className="grid w-full items-start gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          {scannedGuest ? (
            <ScannedGuestCard
              guest={scannedGuest}
              guestFrom={scannedFrom}
              isConfirming={isCheckingIn}
              activeEvent={activeEvent}
              onScanAgain={handleScanAgain}
              onConfirm={(partySize) => checkInScanned(partySize)}
            />
          ) : mode === "scan" ? (
            <ScannerPanel
              scanning={scanner.scanning}
              cameraLabel={scanner.cameraLabel}
              torchSupported={scanner.torchSupported}
              torchOn={scanner.torchOn}
              showSwitchCamera={scanner.cameras.length > 1}
              isFetchingGuest={isFetchingGuest}
              onToggleTorch={() => void scanner.toggleTorch()}
              onSwitchCamera={scanner.switchCamera}
              onViewportReady={() => scanner.restartCurrent()}
            />
          ) : (
            <ManualCheckInForm
              activeEvent={activeEvent}
              isLoading={isFetchingGuest}
              onSelectGuest={(id, event) => void loadGuest(id, event)}
            />
          )}
        </div>
        <CheckedInPanel
          guests={checkedIn.guests}
          total={checkedIn.totalGuests}
          isPending={checkedIn.isPending}
          isError={checkedIn.isError}
        />
      </div>
    </div>
  )
}

export default BukuTamu
