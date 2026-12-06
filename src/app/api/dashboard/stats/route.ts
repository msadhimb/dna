import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createClient } from "@/utils/supabase/server"

const CHECKED_IN_FILTER =
  "checked_in_at.not.is.null,checked_in_at_mantu.not.is.null,checked_in_at_unduh.not.is.null"

export async function GET() {
  const client = createClient(await cookies())
  const { data: claimsData } = await client.auth.getClaims()
  if (!claimsData?.claims) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const [guestsRes, sendedRes, checkedInRes, commentsRes] = await Promise.all([
    client.from("guests").select("id", { count: "exact", head: true }),
    client
      .from("guests")
      .select("id", { count: "exact", head: true })
      .eq("sended", true),
    client
      .from("guests")
      .select("id", { count: "exact", head: true })
      .or(CHECKED_IN_FILTER),
    client.from("comments").select("id", { count: "exact", head: true }),
  ])

  const firstError =
    guestsRes.error ??
    sendedRes.error ??
    checkedInRes.error ??
    commentsRes.error
  if (firstError) {
    return NextResponse.json({ error: firstError.message }, { status: 500 })
  }

  return NextResponse.json({
    totalGuests: guestsRes.count ?? 0,
    totalSended: sendedRes.count ?? 0,
    totalCheckedIn: checkedInRes.count ?? 0,
    totalComments: commentsRes.count ?? 0,
  })
}
