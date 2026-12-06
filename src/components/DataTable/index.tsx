"use client"

import * as React from "react"
import {
  ColumnDef,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  Row,
} from "@tanstack/react-table"
import { useQuery, keepPreviousData } from "@tanstack/react-query"
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
  MoreHorizontal,
  Search,
  X,
} from "lucide-react"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { Button } from "../Button"

export type ActionItem<TData> = {
  label: string
  icon?: React.ReactNode
  onClick: (row: TData) => void

  separator?: boolean

  destructive?: boolean
}

interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[]
  queryKey: string
  fetcher: (params: any) => Promise<any>
  filterColumn?: string
  filterPlaceholder?: string

  actions?: ActionItem<TData>[]
  filters?: Record<string, any>
  toolbarExtra?: React.ReactNode
  // Lebar kolom Actions (px). Default 160 (10rem) seperti kolom lain.
  actionsColumnWidth?: number
  defaultSorting?: SortingState
}

const PAGE_SIZE_OPTIONS = [5, 10, 20, 30, 50]

export function DataTable<TData>({
  columns,
  queryKey,
  fetcher,
  filterPlaceholder = "Search...",
  actions,
  filters,
  toolbarExtra,
  actionsColumnWidth = 160,
  defaultSorting = [{ id: "full_name", desc: false }],
}: DataTableProps<TData>) {
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(20)
  const [search, setSearch] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [sorting, setSorting] = React.useState<SortingState>(defaultSorting)
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = React.useState({})

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  React.useEffect(() => {
    setPage(1)
  }, [JSON.stringify(filters ?? {})])

  const sortDir = sorting[0]?.desc === false ? "asc" : "desc"

  const params = {
    page,
    pageSize,
    search: debouncedSearch,
    sortBy: sorting[0]?.id ?? "full_name",
    sortDir,
    ...(filters ?? {}),
  }

  const { data, isLoading, isError } = useQuery({
    queryKey: [queryKey, params],
    queryFn: () => fetcher(params),
    placeholderData: keepPreviousData,
  })

  const rows = (data?.data?.[queryKey] ??
    data?.data?.guests ??
    data?.data?.comments ??
    []) as TData[]
  const meta = data?.pagination
  const totalPages = meta?.totalPages ?? 1
  const totalItems = meta?.totalItems ?? 0
  const canPrev = page > 1
  const canNext = page < totalPages

  const [showShadow, setShowShadow] = React.useState(false)
  const [fitWidth, setFitWidth] = React.useState<number | null>(null)
  const wrapperRef = React.useRef<HTMLDivElement>(null)

  // Yang benar-benar scroll adalah div overflow-x-auto di dalam komponen
  // Table ([data-slot="table-container"]), bukan wrapper luar.
  const getScrollEl = React.useCallback(() => {
    return (
      wrapperRef.current?.querySelector<HTMLElement>(
        '[data-slot="table-container"]'
      ) ?? null
    )
  }, [])

  const updateShadow = React.useCallback(() => {
    const el = getScrollEl()
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    const hasOverflow = scrollWidth > clientWidth + 1
    const isAtRight = scrollWidth - scrollLeft - clientWidth <= 15
    setShowShadow(hasOverflow && !isAtRight)
  }, [getScrollEl])

  React.useEffect(() => {
    updateShadow()
  }, [rows, updateShadow])

  React.useEffect(() => {
    const el = getScrollEl()
    if (!el) return

    updateShadow()

    const onScroll = () => updateShadow()
    el.addEventListener("scroll", onScroll, { passive: true })

    const resizeObserver = new ResizeObserver(() => {
      updateShadow()
    })
    resizeObserver.observe(el)
    window.addEventListener("resize", updateShadow)
    // Font/viewport settle sesaat setelah mount (mobile)
    const t = setTimeout(updateShadow, 100)

    return () => {
      el.removeEventListener("scroll", onScroll)
      resizeObserver.disconnect()
      window.removeEventListener("resize", updateShadow)
      clearTimeout(t)
    }
  }, [getScrollEl, updateShadow])

  const columnsWithActions = React.useMemo<ColumnDef<TData, unknown>[]>(() => {
    if (!actions?.length) return columns

    const actionColumn: ColumnDef<TData, unknown> = {
      id: "actions",
      enableHiding: false,
      size: actionsColumnWidth,
      minSize: actionsColumnWidth,
      header: () => <div className="text-center">Actions</div>,
      cell: ({ row }: { row: Row<TData> }) => (
        <div className="flex justify-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="font-manrope min-w-50">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              {actions.map((action, index) => (
                <React.Fragment key={index}>
                  {action.separator && <DropdownMenuSeparator />}
                  <DropdownMenuItem
                    onClick={() => action.onClick(row.original)}
                    className={cn(
                      "flex items-center gap-2 cursor-pointer ",
                      action.destructive
                        ? "text-red-500 focus:text-red-500 focus:bg-red-50/10"
                        : ""
                    )}
                  >
                    {action.icon && (
                      <span className="shrink-0">{action.icon}</span>
                    )}
                    <span>{action.label}</span>
                  </DropdownMenuItem>
                </React.Fragment>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    }

    return [...columns, actionColumn]
  }, [columns, actions, actionsColumnWidth])

  const table = useReactTable({
    data: rows,
    columns: columnsWithActions,
    defaultColumn: {
      size: 160,
      minSize: 20,
    },
    manualPagination: true,
    manualSorting: true,
    pageCount: totalPages,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      pagination: { pageIndex: page - 1, pageSize },
    },
    onSortingChange: (updater) => {
      setSorting(updater)
      setPage(1)
    },
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  React.useEffect(() => {
    const el = wrapperRef.current
    if (!el) return
    const measure = () => setFitWidth(el.clientWidth)
    measure()
    const resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(el)
    return () => resizeObserver.disconnect()
  }, [])

  const totalSize = table.getCenterTotalSize()
  // Kunci lebar kolom (fixed + scroll) hanya bila: ada data DAN total
  // lebar kolom melebihi wadah. Kalau kolom sedikit / muat / kosong,
  // tabel melebar natural (w-full) tanpa overflow.
  const useFixedLayout =
    rows.length > 0 && fitWidth !== null && totalSize > fitWidth

  return (
    <div className="w-full max-w-full min-w-0 space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/40 p-3 shadow-sm sm:p-3.5 lg:flex-row lg:items-center">
        <div className="relative w-full shrink-0 lg:max-w-[280px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={filterPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-lg bg-background pr-9 pl-9 text-sm shadow-xs transition-all placeholder:text-muted-foreground/70 focus-visible:border-primary/50 focus-visible:ring-primary/20"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
        {toolbarExtra && (
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center lg:ml-auto lg:justify-end">
            {toolbarExtra}
          </div>
        )}
      </div>

      <div
        ref={wrapperRef}
        className="w-full overflow-hidden rounded-md border border-border bg-white dark:bg-black"
      >
        <Table
          className={useFixedLayout ? "table-fixed" : undefined}
          style={useFixedLayout ? { width: totalSize } : { width: "100%" }}
        >
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:!bg-transparent">
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    style={
                      useFixedLayout
                        ? { width: header.getSize() }
                        : { minWidth: header.getSize() }
                    }
                    className={cn(
                      "border-b border-border bg-neutral-100 px-4 py-3 whitespace-nowrap dark:bg-neutral-900",
                      // overflow-hidden agar teks header terpotong rapi saat
                      // kolom dipersempit — kecuali Actions (bayangannya
                      // menjulur ke kiri dan harus tetap terlihat).
                      header.id !== "actions" && "overflow-hidden",
                      header.id === "actions" &&
                        "relative sticky right-0 z-20 border-l border-border/50 bg-neutral-100 dark:bg-neutral-900"
                    )}
                  >
                    {header.id === "actions" && (
                      <div className="absolute top-0 -left-3 bottom-0 w-3 pointer-events-none bg-linear-to-l from-muted/30 dark:from-white/2  to-transparent" />
                    )}
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {isLoading ? (
              <TableRow className="hover:!bg-transparent">
                <TableCell
                  colSpan={columnsWithActions.length}
                  className="h-32 text-center border-border"
                >
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow className="hover:!bg-transparent">
                <TableCell
                  colSpan={columnsWithActions.length}
                  className="h-24 text-center text-red-500 border-border"
                >
                  Failed to load data. Please try again.
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="bg-white hover:bg-neutral-50! data-[state=selected]:bg-neutral-100! has-aria-expanded:bg-neutral-100! dark:bg-black dark:hover:bg-neutral-900! dark:data-[state=selected]:bg-neutral-900! dark:has-aria-expanded:bg-neutral-900!"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      style={
                        useFixedLayout
                          ? { width: cell.column.getSize() }
                          : { minWidth: cell.column.getSize() }
                      }
                      className={cn(
                        "border-b border-border bg-white px-4 py-3 break-all whitespace-break-spaces dark:bg-black",
                        cell.column.id === "actions" &&
                          "relative sticky right-0 z-10 border-l border-border/50 bg-white dark:bg-black"
                      )}
                    >
                      {cell.column.id === "actions" && showShadow && (
                        <div className="absolute top-0 -left-3 bottom-0 w-3 pointer-events-none bg-linear-to-l from-muted/30 dark:from-white/2 to-transparent" />
                      )}
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:!bg-transparent">
                <TableCell
                  colSpan={columnsWithActions.length}
                  className="h-24 text-center text-muted-foreground border-border"
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col gap-3 px-1 py-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground sm:text-sm">
          {totalItems} row(s) total.
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:justify-end">
          <div className="flex items-center gap-2">
            <p className="text-xs font-medium whitespace-nowrap sm:text-sm">
              Rows per page
            </p>
            <Select
              value={`${pageSize}`}
              onValueChange={(v) => {
                setPageSize(Number(v))
                setPage(1)
              }}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue placeholder={pageSize} />
              </SelectTrigger>
              <SelectContent side="top" className="font-manrope">
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <SelectItem key={size} value={`${size}`}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="flex items-center text-xs font-medium whitespace-nowrap sm:text-sm">
            Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="hidden h-8 w-8 p-0 sm:flex"
              onClick={() => setPage(1)}
              disabled={!canPrev}
            >
              <span className="sr-only">First page</span>
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => setPage((p) => p - 1)}
              disabled={!canPrev}
            >
              <span className="sr-only">Previous page</span>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => setPage((p) => p + 1)}
              disabled={!canNext}
            >
              <span className="sr-only">Next page</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="hidden h-8 w-8 p-0 sm:flex"
              onClick={() => setPage(totalPages)}
              disabled={!canNext}
            >
              <span className="sr-only">Last page</span>
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
