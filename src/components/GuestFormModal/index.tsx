"use client"

import React, { useEffect, useState } from "react"
import { useForm, Controller } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import { Copy, Check, Loader2, Link2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { FormInput } from "@/components/Form/FormInput"
import { FormDropdown } from "@/components/Form/FormDropdown"
import { guestFromList } from "@/helper/guestFormList"
import { toast } from "sonner"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { NumericFormat } from "react-number-format"
import { Button } from "../Button"
import { defaultGuestValues } from "./form"
import { guestFormSchema } from "./validation"
import Card from "../Card"
import clientApi from "@/services/client"

export type GuestFormModalProps = {
  isModal?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  // Sembunyikan judul dalam form (dipakai saat form ditanam di Card
  // yang sudah punya header sendiri, mis. Dashboard).
  hideHeader?: boolean
} & (
  | {
      mode: "create"
      onSuccess?: (guestId: string, link: string) => void
    }
  | {
      mode: "edit"
      guest: typeof defaultGuestValues & { id: string }
      onSuccess?: () => void
    }
)

const HEADER_TITLE = "Buat Link Undangan"
const HEADER_DESCRIPTION =
  "Isi form berikut untuk membuat link undangan personal."

const GuestFormModal = (props: GuestFormModalProps) => {
  const { mode, isModal = true } = props
  const isEdit = mode === "edit"
  const openState = isModal ? props.open : true
  const origin = typeof window !== "undefined" ? window.location.origin : ""

  const [isLoading, setIsLoading] = useState(false)
  const [generatedLink, setGeneratedLink] = useState("")
  const [copied, setCopied] = useState(false)
  const queryClient = useQueryClient()

  const saveGuest = useMutation({
    mutationFn: async (values: typeof defaultGuestValues) => {
      const endpoint =
        isEdit && "guest" in props ? `/guests/${props.guest.id}` : "/guests"
      const result = await clientApi({
        url: endpoint,
        method: isEdit ? "PATCH" : "POST",
        data: values,
      })
      return result
    },
  })

  const form = useForm({
    resolver: yupResolver(guestFormSchema),
    defaultValues: defaultGuestValues,
    mode: "onSubmit",
  })

  const handleSubmit = form.handleSubmit(async (values) => {
    setIsLoading(true)
    const toastId = toast.loading(
      isEdit ? "Menyimpan perubahan..." : "Membuat link..."
    )
    try {
      const result = await saveGuest.mutateAsync(values)
      queryClient.invalidateQueries({ queryKey: ["guests"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
      const id =
        result?.ids?.[0] ?? ("guest" in props ? props.guest.id : result?.id)
      if (id) setGeneratedLink(`${origin}/${id}`)
      toast.success(
        isEdit ? "Data tamu berhasil diperbarui" : "Link berhasil dibuat",
        { id: toastId }
      )
      if (isEdit) {
        if ("onSuccess" in props) props.onSuccess?.()
      } else if ("onSuccess" in props && id) {
        props.onSuccess?.(id, `${origin}/${id}`)
      }
      if (isModal) props.onOpenChange?.(false)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal menyimpan data tamu",
        { id: toastId }
      )
    } finally {
      setIsLoading(false)
    }
  })

  const handleCopy = async () => {
    if (!generatedLink) return
    await navigator.clipboard.writeText(generatedLink)
    setCopied(true)
    toast.success("Link disalin!")
    setTimeout(() => setCopied(false), 2000)
  }

  useEffect(() => {
    if (isEdit && openState && "guest" in props) {
      form.reset({
        full_name: props.guest.full_name,
        guest_from: props.guest.guest_from,
        guest_total: props.guest.guest_total ?? 1,
        mantu_status: props.guest.mantu_status,
        unduh_mantu_status: props.guest.unduh_mantu_status,
        physical_invitation: props.guest.physical_invitation,
      })
      setGeneratedLink(`${origin}/${props.guest.id}`)
    } else if (!isEdit && openState) {
      form.reset(defaultGuestValues)
      setGeneratedLink("")
    }
  }, [openState, isEdit, props, origin])

  const submitButtonContent = () => {
    if (isLoading) {
      return (
        <>
          <Loader2 className="size-4 animate-spin mr-2" />
          {isEdit ? "Menyimpan perubahan..." : "Membuat link..."}
        </>
      )
    }
    return isEdit ? "Simpan Perubahan" : "Generate Link"
  }

  const renderHeader = () =>
    isModal ? (
      <DialogHeader className={`gap-0`}>
        <DialogTitle className="text-2xl">{HEADER_TITLE}</DialogTitle>
        <DialogDescription className="text-md">
          {HEADER_DESCRIPTION}
        </DialogDescription>
      </DialogHeader>
    ) : (
      <div className={` flex flex-col gap-1`}>
        <h1 className="text-2xl font-semibold text-foreground">
          {HEADER_TITLE}
        </h1>
        <p className="text-md text-muted-foreground">{HEADER_DESCRIPTION}</p>
      </div>
    )

  const renderFields = () => (
    <div className={`flex flex-col gap-5`}>
      <Controller
        control={form.control}
        name="full_name"
        render={({ field, fieldState }) => (
          <div className="flex flex-col gap-1">
            <FormInput
              {...field}
              label="Nama Tamu"
              placeholder="Contoh: Budi Santoso"
              required
              disabled={isLoading}
              error={fieldState.error?.message}
            />
          </div>
        )}
      />

      <Controller
        control={form.control}
        name="guest_from"
        render={({ field, fieldState }) => (
          <div className="flex flex-col gap-1">
            <FormDropdown
              {...field}
              label="Tamu Dari"
              options={guestFromList.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              placeholder="Pilih asal tamu"
              required
              disabled={isLoading}
              error={fieldState.error?.message}
            />
          </div>
        )}
      />

      <Controller
        control={form.control}
        name="guest_total"
        render={({ field, fieldState }) => (
          <div className="flex flex-col gap-1">
            <NumericFormat
              value={field.value}
              thousandSeparator="."
              decimalSeparator=","
              allowNegative={false}
              decimalScale={0}
              onValueChange={(values) => {
                field.onChange(values.floatValue)
              }}
              label="Jumlah Tamu"
              placeholder="Contoh: 2"
              required
              disabled={isLoading}
              customInput={FormInput}
              error={fieldState.error?.message}
            />
          </div>
        )}
      />

      <div className="space-y-2">
        <Label
          htmlFor={"detail"}
          className="font-sans text-[10px] font-bold tracking-[0.30em] uppercase text-wedding-text-secondary md:text-[11px]"
        >
          Detail Undangan
        </Label>
        <div className="grid grid-cols-2 gap-4">
          <Controller
            control={form.control}
            name="mantu_status"
            render={({ field }) => (
              <div className="flex flex-row items-center justify-between rounded-lg border border-input p-3 flex-1 bg-transparent">
                <div className="space-y-0.5">
                  <Label className="font-sans text-[10px] md:text-[11px] font-bold tracking-[0.30em] uppercase">
                    Mantu
                  </Label>
                </div>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isLoading}
                />
              </div>
            )}
          />
          <Controller
            control={form.control}
            name="unduh_mantu_status"
            render={({ field }) => (
              <div className="flex flex-row items-center justify-between rounded-lg border border-input p-3 flex-1 bg-transparent">
                <div className="space-y-0.5">
                  <Label className="font-sans text-[10px] md:text-[11px] font-bold tracking-[0.30em] uppercase">
                    Ngunduh Mantu
                  </Label>
                </div>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isLoading}
                />
              </div>
            )}
          />
          <div className="col-span-2">
            <Controller
              control={form.control}
              name="physical_invitation"
              render={({ field }) => (
                <div className="flex flex-row items-center justify-between rounded-lg border border-input p-3 flex-1 bg-transparent">
                  <div className="space-y-0.5">
                    <Label className="font-sans text-[10px] md:text-[11px] font-bold tracking-[0.30em] uppercase">
                      Undangan Fisik
                    </Label>
                  </div>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={isLoading}
                  />
                </div>
              )}
            />
          </div>
        </div>
      </div>

      {generatedLink && (
        <div className="flex flex-col gap-2">
          <Label className="font-sans text-[10px] md:text-[11px] font-bold tracking-[0.30em] uppercase">
            Link undangan:
          </Label>
          <div className="flex items-center gap-2 bg-border border border-border rounded-md px-3 py-2">
            <Link2 className="size-4 text-muted dark:text-white shrink-0" />
            <span className="text-xs text-muted dark:text-white break-all flex-1 select-all font-mono">
              {generatedLink}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="shrink-0 text-muted dark:text-white hover:text-primary transition-colors p-1"
              title="Salin link"
            >
              {copied ? (
                <Check className="size-4 text-muted" />
              ) : (
                <Copy className="size-4" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )

  const renderActions = () =>
    isModal ? (
      <DialogFooter
        className={`flex flex-col-reverse sm:flex-row justify-end items-center gap-2 py-4 border-t border-border bg-muted dark:bg-border !m-0 !mx-0 px-6 !mb-0 my-auto`}
      >
        <Button
          type="button"
          variant="destructive"
          onClick={() => props.onOpenChange?.(false)}
          disabled={isLoading}
        >
          Batal
        </Button>
        <Button type="button" onClick={handleSubmit} disabled={isLoading}>
          {submitButtonContent()}
        </Button>
      </DialogFooter>
    ) : (
      <div className={``}>
        <Button
          type="button"
          onClick={handleSubmit}
          className="w-full"
          disabled={isLoading}
        >
          {submitButtonContent()}
        </Button>
      </div>
    )

  const content = (
    <>
      {isModal ? (
        <div className="px-6 py-6 pb-0 flex flex-col gap-8">
          {renderHeader()}
          {renderFields()}
        </div>
      ) : (
        <>
          {!props.hideHeader && renderHeader()}
          {renderFields()}
        </>
      )}
      {renderActions()}
    </>
  )

  if (isModal) {
    return (
      <Dialog open={props.open} onOpenChange={props.onOpenChange}>
        <DialogContent className="max-w-[calc(100%-2rem)]! sm:max-w-2xl! flex flex-col justify-center gap-8 !p-0 overflow-hidden max-h-[90vh]">
          {content}
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <div className="w-full h-full flex items-center justify-center">
      <Card className="w-full max-w-2xl flex flex-col gap-8 p-5 sm:p-8">
        {content}
      </Card>
    </div>
  )
}

export default GuestFormModal
