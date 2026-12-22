"use client"

import { useEffect, useState } from "react"
import { QRCodeSVG } from "qrcode.react"
import {
  CalendarCheck2,
  Check,
  Copy,
  Gift,
  Link2,
  Loader2,
  MapPin,
  Pencil,
  Send,
  TicketCheck,
  Users,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { guestFromList } from "@/helper/guestFormList"
import { cn } from "@/lib/utils"
import SectionLabel from "./components/SectionLabel"
import StatusCard from "./components/StatusCard"
import CheckInRow from "./components/CheckInRow"
import { NumericFormat } from "react-number-format"
import { FormInput } from "@/components/Form/FormInput"
import { Controller, useForm } from "react-hook-form"
import clientApi from "@/services/client"
import { useMutation, useQueryClient } from "@tanstack/react-query"

type GuestDetailModalProps = {
  guest: any | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCopyLink: (id: string) => void
}

const GuestDetailModal = ({
  guest,
  open,
  onOpenChange,
  onCopyLink,
}: GuestDetailModalProps) => {
  const queryClient = useQueryClient()

  const [copied, setCopied] = useState(false)
  const [editDonation, setEditDonation] = useState(false)

  const form = useForm({
    defaultValues: {
      donations: 0,
    },
  })
  const { control, watch, reset, setValue } = form

  const { mutateAsync: updateDonation, isPending: isUpdateDonationPending } =
    useMutation({
      mutationFn: async (values: number) => {
        const payload = {
          donations: values,
        }
        const res = await clientApi({
          url: `/guests/${guest?.id}/donation`,
          method: "PATCH",
          data: payload,
        })
        return res
      },
      onSuccess: () => {
        setEditDonation(false)
        queryClient.invalidateQueries({
          queryKey: ["guests"],
        })
      },
    })

  const origin = typeof window !== "undefined" ? window.location.origin : ""
  const link = guest ? `${origin}/${guest.id}` : ""
  const fromName =
    guestFromList.find((g) => g.id === guest?.guest_from)?.name ??
    guest?.guest_from ??
    "-"
  const initial =
    String(guest?.full_name ?? "?")
      .trim()
      .charAt(0)
      .toUpperCase() || "?"
  const checkedAny = !!(
    guest?.checked_in_at_mantu ||
    guest?.checked_in_at_unduh ||
    guest?.checked_in_at
  )

  const showMantu = guest?.mantu_status === true
  const showUnduh = guest?.unduh_mantu_status === true
  const showMantuIn = showMantu || (!showMantu && !showUnduh)
  const showUnduhIn = showUnduh || (!showMantu && !showUnduh)

  const handleCopy = async () => {
    if (!guest) return
    onCopyLink(guest.id)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const onOpenChangeParent = (value: boolean) => {
    onOpenChange(value)
    setEditDonation(false)
    reset()
  }

  useEffect(() => {
    setValue("donations", guest?.donations || 0)
  }, [guest])

  return (
    <Dialog open={open} onOpenChange={onOpenChangeParent}>
      <DialogContent className="w-full max-h-[90vh] max-w-[calc(100%-2rem)]! gap-0 overflow-hidden p-0 md:max-w-[50vw]!">
        {/* Header identitas */}
        <div className="border-b border-wedding-border bg-wedding-surface/70 px-4 pt-4 pb-3 sm:px-5 sm:pt-5 sm:pb-4">
          <DialogHeader className="flex-row items-center gap-2.5 text-left sm:gap-3">
            <div className="min-w-0 flex-1">
              <DialogTitle className="truncate font-serif text-lg leading-tight sm:text-[22px]">
                {"Detail Tamu"}
              </DialogTitle>
            </div>
          </DialogHeader>
        </div>

        <div className="max-h-[calc(90vh-112px)] space-y-4 overflow-y-auto px-4 py-4 sm:space-y-5 sm:px-5 sm:py-5">
          {/* Tiket + QR */}
          <section className="space-y-2.5">
            <SectionLabel>Tiket Masuk</SectionLabel>
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-wedding-border-accent bg-wedding-surface/60 p-4 text-center sm:p-5">
              <div className="w-full max-w-[192px] rounded-2xl bg-white p-3 shadow-md ring-1 ring-black/5">
                {guest ? (
                  <QRCodeSVG
                    value={link || guest.id}
                    size={168}
                    className="h-auto w-full"
                  />
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                Tunjukkan QR ini kepada panitia saat check-in
              </p>
              <div className="flex w-full items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 shadow-xs">
                <Link2 className="size-4 shrink-0 text-muted" />
                <span className="flex-1 truncate text-left font-mono text-xs select-all">
                  {link}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className={cn(
                    "flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                    copied
                      ? "bg-emerald-500/10 text-emerald-600"
                      : "bg-muted/40 text-secondary hover:bg-muted/60 hover:text-foreground"
                  )}
                  title="Salin link"
                >
                  {copied ? (
                    <>
                      <Check size={13} className="mr-1" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy size={13} className="mr-1" /> Salin
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* Detail undangan */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <SectionLabel>Detail Undangan</SectionLabel>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2 flex min-w-0 items-center gap-2.5 rounded-2xl border border-border/70 bg-card/50 p-2.5 sm:gap-3 sm:px-3.5 sm:py-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted/20 text-muted-foreground sm:size-9">
                  {initial}
                </span>
                <div className="min-w-0 flex-1">
                  <dt className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase sm:text-[11px]">
                    Nama Tamu
                  </dt>
                  <dd className="mt-0.5 truncate font-serif text-base font-bold text-foreground sm:text-lg">
                    {guest?.full_name ?? "-"}
                  </dd>
                </div>
              </div>
              <div className="col-span-2 flex min-w-0 items-center gap-2.5 rounded-2xl border border-border/70 bg-card/50 p-2.5 sm:gap-3 sm:px-3.5 sm:py-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted/20 text-muted-foreground sm:size-9">
                  <MapPin className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <dt className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase sm:text-[11px]">
                    Tamu Dari
                  </dt>
                  <dd className="truncate text-[13px] font-semibold text-foreground sm:text-sm">
                    {fromName}
                  </dd>
                </div>
              </div>
              <div className="col-span-2 md:col-span-1 flex min-w-0 items-center gap-2 rounded-2xl border border-border/70 bg-card/50 p-2.5 sm:gap-3 sm:px-3.5 sm:py-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted/20 text-muted-foreground sm:size-9">
                  <Users className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <dt className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase sm:text-[11px]">
                    Total Tamu
                  </dt>
                  <dd className="truncate text-[13px] font-semibold text-foreground tabular-nums sm:text-sm">
                    {guest?.guest_total ?? 0} orang
                  </dd>
                </div>
              </div>
              <div className="col-span-2 md:col-span-1 flex min-w-0 items-center gap-2 rounded-2xl border border-border/70 bg-card/50 p-2.5 sm:gap-3 sm:px-3.5 sm:py-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted/20 text-muted-foreground sm:size-9">
                  <Gift className="size-4" />
                </span>
                {editDonation ? (
                  <div className="min-w-0 flex-1">
                    <Controller
                      control={control}
                      name="donations"
                      render={({ field }) => (
                        <NumericFormat
                          {...field}
                          value={field.value}
                          thousandSeparator="."
                          allowNegative={false}
                          decimalScale={0}
                          onValueChange={(values: any) => {
                            field.onChange(values.floatValue)
                          }}
                          onChange={() => {}}
                          customInput={FormInput}
                          prefix="Rp "
                          decimalSeparator=","
                          disabled={isUpdateDonationPending}
                        />
                      )}
                    />
                  </div>
                ) : (
                  <div className="min-w-0 flex-1">
                    <dt className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase sm:text-[11px]">
                      Donasi
                    </dt>
                    <dd className="truncate text-[13px] font-semibold text-foreground tabular-nums sm:text-sm">
                      Rp{" "}
                      {Number(watch("donations") || 0).toLocaleString("id-ID")}
                    </dd>
                  </div>
                )}

                <button
                  className="text-muted"
                  onClick={() =>
                    editDonation
                      ? updateDonation(watch("donations"))
                      : setEditDonation(!editDonation)
                  }
                >
                  {editDonation ? (
                    isUpdateDonationPending ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Check size={15} />
                    )
                  ) : (
                    <Pencil size={15} />
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* Status undangan */}
          <section className="space-y-2.5">
            <SectionLabel>Undangan</SectionLabel>
            <div className="grid grid-cols-2 gap-2">
              <StatusCard
                icon={<CalendarCheck2 className="size-4" />}
                label="Mantu"
                value={guest?.mantu_status ? "Diundang" : "Tidak"}
                ok={guest?.mantu_status === true}
              />

              <StatusCard
                icon={<Gift className="size-4" />}
                label="Ngunduh"
                value={guest?.unduh_mantu_status ? "Diundang" : "Tidak"}
                ok={guest?.unduh_mantu_status === true}
              />
              <StatusCard
                icon={<TicketCheck className="size-4" />}
                label="Fisik"
                value={guest?.physical_invitation ? "Ya" : "Tidak"}
                ok={guest?.physical_invitation === true}
              />
              <StatusCard
                icon={<Send className="size-4" />}
                label="WA Terkirim"
                value={guest?.sended ? "Sudah" : "Belum"}
                ok={guest?.sended === true}
              />
            </div>
          </section>

          {/* Kehadiran */}
          <section className="space-y-2.5">
            <SectionLabel>Kehadiran</SectionLabel>
            <div
              className={cn(
                "flex items-center gap-3 rounded-2xl border px-4 py-3",
                checkedAny
                  ? "border-emerald-500/25 bg-emerald-500/[0.07]"
                  : "border-border/70 bg-card/50"
              )}
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full border font-serif text-lg font-bold",
                  checkedAny
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                    : "border-border bg-muted/20 text-muted-foreground"
                )}
              >
                {checkedAny ? <Check className="size-5" /> : "–"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  {checkedAny ? "Sudah check-in" : "Belum check-in"}
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {checkedAny
                    ? `+${Number(guest?.guest_total) || 0} orang masuk`
                    : "Belum ada kedatangan tercatat"}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {showMantuIn ? (
                <CheckInRow
                  label="Mantu In"
                  iso={guest?.checked_in_at_mantu ?? guest?.checked_in_at}
                  highlight={
                    !!(guest?.checked_in_at_mantu ?? guest?.checked_in_at)
                  }
                />
              ) : null}
              {showUnduhIn ? (
                <CheckInRow
                  label="Ngunduh In"
                  iso={guest?.checked_in_at_unduh}
                  highlight={!!guest?.checked_in_at_unduh}
                />
              ) : null}
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default GuestDetailModal
