import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import clientApi from "@/services/client"
import type { Comment, CommentInput } from "@/types/comment"

const PAGE_SIZE = 5

export const useComments = (guestId: string | undefined) => {
  const queryClient = useQueryClient()
  const commentsKey = ["comments", guestId] as const

  const comments = useInfiniteQuery<Comment[]>({
    queryKey: commentsKey,
    enabled: Boolean(guestId),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      clientApi({
        url: "/comments",
        method: "GET",
        params: { limit: PAGE_SIZE, offset: pageParam },
      }),
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length * PAGE_SIZE : undefined,
  })

  const createComment = useMutation({
    mutationFn: (input: Omit<CommentInput, "guest_id">) =>
      clientApi({
        url: "/comments",
        method: "POST",
        data: { ...input, guest_id: guestId },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey }),
  })

  const updateComment = useMutation({
    mutationFn: ({ id, ...input }: Partial<CommentInput> & { id: string }) =>
      clientApi({
        url: `/comments/${id}`,
        method: "PATCH",
        params: { guest_id: guestId },
        data: { ...input, guest_id: guestId },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey }),
  })

  const deleteComment = useMutation({
    mutationFn: (id: string) =>
      clientApi({
        url: `/comments/${id}`,
        method: "DELETE",
        params: { guest_id: guestId },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey }),
  })

  return {
    ...comments,
    data: comments.data?.pages.flat() ?? [],
    createComment,
    updateComment,
    deleteComment,
  }
}
