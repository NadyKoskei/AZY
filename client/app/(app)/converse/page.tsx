// app/(app)/converse/page.tsx  ->  /converse
// FR-15 / UC-11 — the shared conversation feed.
//
// This is the most egalitarian page on AZY: every role posts, replies and likes
// with identical rights, Enthusiasts included (SRS 2.2). Note there is not a
// single role check in this file — that absence is deliberate.

'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Flag, Heart, MessageCircle, Send, Trash2 } from 'lucide-react'
import { apiError, converse } from '@/lib/api'
import {
  Avatar, Button, Card, EASE_OUT, EmptyState, ErrorNote, MediaFrame, PageHeader,
  RoleBadge, Skeleton, SuccessNote, inputClass, timeAgo,
} from '@/app/components/ui'
import MediaPicker from '@/app/components/media/MediaPicker'
import type { ConversePost, MediaKind } from '@/types'

export default function ConversePage() {
  const [posts, setPosts] = useState<ConversePost[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Composer state
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [mediaType, setMediaType] = useState<MediaKind>('image')
  const [posting, setPosting] = useState(false)

  // Load the first page on mount.
  useEffect(() => { load(1) }, [])

  async function load(target: number) {
    try {
      const { posts: batch, hasMore } = await converse.list(target)
      // Page 1 replaces the list; later pages append (the "Load more" pattern).
      setPosts((prev) => (target === 1 ? batch : [...prev, ...batch]))
      setHasMore(hasMore)
      setPage(target)
    } catch (err) {
      setError(apiError(err))
    } finally {
      setLoading(false)
    }
  }

  async function handlePost(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) return
    setPosting(true)
    setError(null)
    try {
      const { post } = await converse.create({
        content,
        imageUrl: imageUrl || undefined,
        mediaType,
      })
      // Prepend so the new post appears instantly without refetching the feed.
      setPosts((prev) => [post, ...prev])
      setContent('')
      setImageUrl('')
    } catch (err) {
      setError(apiError(err))
    } finally {
      setPosting(false)
    }
  }

  // Replaces one post in the list, leaving the rest untouched. Used by every
  // child action (like, reply, delete) so React re-renders only what changed.
  const replacePost = (updated: ConversePost) =>
    setPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)))

  const removePost = (id: string) =>
    setPosts((prev) => prev.filter((p) => p._id !== id))

  return (
    <>
      <PageHeader
        eyebrow="Converse"
        title="The conversation"
        subtitle="One feed, every role. Artists, collectives, spaces and enthusiasts all post here as equals."
      />

      <ErrorNote message={error} />
      <SuccessNote message={notice} onDone={() => setNotice(null)} />

      {/* Composer — shown to everyone, no role gate (FR-15). */}
      <Card className="mb-6 p-4">
        <form onSubmit={handlePost}>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What are you working on?"
            rows={3}
            maxLength={800}
            className={`${inputClass} resize-none border-transparent bg-[var(--surface-cream)]`}
          />

          {/* Optional photo or video, picked from your own uploads. Leave it
              empty for a text-only post. */}
          <div className="mt-3">
            <MediaPicker
              label="Attach something (optional)"
              value={imageUrl}
              onChange={(url, kind) => { setImageUrl(url); setMediaType(kind) }}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between">
            <span className="text-[11px] text-[var(--text-muted)]">{content.length}/800</span>
            <Button type="submit" loading={posting} disabled={!content.trim()}>
              <Send size={13} /> Post
            </Button>
          </div>
        </form>
      </Card>

      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-36" />)}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState title="Nobody has posted yet" hint="Be the first — say what you are making." />
      ) : (
        <div className="flex flex-col gap-3">
          {posts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              onUpdate={replacePost}
              onRemove={removePost}
              onNotice={setNotice}
              onError={setError}
            />
          ))}
        </div>
      )}

      {/* Pagination: the backend caps each page, so the feed loads in chunks
          rather than fetching thousands of posts at once (NFR-04). */}
      {hasMore && !loading && (
        <div className="mt-5 flex justify-center">
          <Button variant="ghost" onClick={() => load(page + 1)}>Load more</Button>
        </div>
      )}
    </>
  )
}

// --- One post, with its replies ------------------------------------------
function PostCard({
  post, onUpdate, onRemove, onNotice, onError,
}: {
  post: ConversePost
  onUpdate: (p: ConversePost) => void
  onRemove: (id: string) => void
  onNotice: (m: string) => void
  onError: (m: string) => void
}) {
  const [showReplies, setShowReplies] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [replying, setReplying] = useState(false)

  // Optimistic like: flip the heart immediately, then confirm with the server.
  // If the request fails we put it back, so the UI never lies for long.
  async function handleLike() {
    const before = { liked: post.likedByMe, count: post.likeCount }
    onUpdate({ ...post, likedByMe: !before.liked, likeCount: before.count + (before.liked ? -1 : 1) })
    try {
      const { liked, likeCount } = await converse.toggleLike(post._id)
      onUpdate({ ...post, likedByMe: liked, likeCount })
    } catch {
      onUpdate({ ...post, likedByMe: before.liked, likeCount: before.count })
    }
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault()
    if (!replyText.trim()) return
    setReplying(true)
    try {
      // The API returns the whole post with the new reply already inside it,
      // so there's nothing to merge by hand.
      const { post: updated } = await converse.reply(post._id, replyText)
      onUpdate(updated)
      setReplyText('')
    } catch (err) {
      onError(apiError(err))
    } finally {
      setReplying(false)
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this post?')) return
    try {
      await converse.remove(post._id)
      onRemove(post._id)
    } catch (err) {
      onError(apiError(err))
    }
  }

  async function handleFlag() {
    try {
      const { message } = await converse.flag(post._id) // FR-12 moderation queue
      onNotice(message)
    } catch (err) {
      onError(apiError(err))
    }
  }

  return (
    <Card className="p-4">
      <div className="flex gap-3">
        <Avatar name={post.authorId?.name} size={36} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/profile/${post.authorId?._id}`}
              className="text-[13px] font-medium text-[var(--text-primary)] hover:underline">
              {post.authorId?.name}
            </Link>
            <RoleBadge role={post.authorId?.role} />
            <span className="text-[11px] text-[var(--text-muted)]">{timeAgo(post.createdAt)}</span>
          </div>

          <p className="mt-1.5 whitespace-pre-wrap text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
            {post.content}
          </p>

          {/* Only render the media area when something was actually attached.
              MediaFrame picks <img> or <video> from mediaType, which is what
              makes an attached video playable in the feed. */}
          {post.imageUrl && (
            <div className="mx-auto mt-3 w-fit max-w-full overflow-hidden rounded-xl border border-line bg-paper-deep">
              <MediaFrame
                src={post.imageUrl}
                kind={post.mediaType === 'video' ? 'video' : 'image'}
                alt="Attached media"
                tint="cream"
                fit="contain"
                className="block h-auto max-h-[min(70vh,32rem)] w-auto max-w-full object-contain"
              />
            </div>
          )}

          {/* Actions: liking, replying and flagging are open to all roles. */}
          <div className="mt-3 flex items-center gap-4 text-[12px] text-[var(--text-muted)]">
            <button onClick={handleLike}
              className="flex items-center gap-1 transition-colors hover:text-[var(--azy-red)]">
              <Heart size={13} fill={post.likedByMe ? 'var(--azy-red)' : 'none'}
                className={post.likedByMe ? 'text-[var(--azy-red)]' : ''} />
              {post.likeCount || ''}
            </button>

            <button onClick={() => setShowReplies((v) => !v)}
              className="flex items-center gap-1 transition-colors hover:text-[var(--text-primary)]">
              <MessageCircle size={13} /> {post.replyCount || ''} Reply
            </button>

            {/* You can't report your own post — only someone else's. */}
            {!post.isMine && (
              <button onClick={handleFlag} title="Report to moderators"
                className="flex items-center gap-1 transition-colors hover:text-[var(--azy-red)]">
                <Flag size={12} />
              </button>
            )}

            {/* Delete appears for the author; the API also allows admins. */}
            {post.isMine && (
              <button onClick={handleDelete}
                className="ml-auto flex items-center gap-1 transition-colors hover:text-[var(--azy-red)]">
                <Trash2 size={12} />
              </button>
            )}
          </div>

          {showReplies && (
            <div className="mt-3 border-t border-[var(--border-faint)] pt-3">
              {post.replies?.map((reply) => (
                <div key={reply._id} className="mb-2.5 flex gap-2.5">
                  <Avatar name={reply.authorId?.name} size={26} />
                  <div className="min-w-0">
                    <p className="text-[12px]">
                      <span className="font-medium text-[var(--text-primary)]">
                        {reply.authorId?.name}
                      </span>{' '}
                      <span className="text-[var(--text-muted)]">{timeAgo(reply.createdAt)}</span>
                    </p>
                    <p className="text-[13px] text-[var(--text-secondary)]">{reply.content}</p>
                  </div>
                </div>
              ))}

              <form onSubmit={handleReply} className="mt-2 flex gap-2">
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply…"
                  maxLength={500}
                  className={`${inputClass} text-[13px]`}
                />
                <Button type="submit" variant="accent" loading={replying} disabled={!replyText.trim()}>
                  <Send size={12} />
                </Button>
              </form>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
