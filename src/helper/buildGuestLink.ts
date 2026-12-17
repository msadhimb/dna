export const buildGuestLink = (id: string) => {
  const origin = typeof window !== "undefined" ? window.location.origin : ""
  return `${origin}/${id}`
}
