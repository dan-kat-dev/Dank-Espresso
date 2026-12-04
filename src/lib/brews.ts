/**
 * The "Your shots" wall: photos and videos people upload of their espresso,
 * stored in a public Supabase Storage bucket. No database table: the bucket
 * listing is the gallery. Limits (size, type, total count) are enforced by
 * Supabase, see supabase/setup.sql; the checks here only give a friendlier
 * message before uploading.
 */
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const BUCKET = 'brews'
export const MAX_BYTES = 25 * 1024 * 1024
export const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm'

/** Unset until the Supabase env vars exist, and then the wall hides itself. */
const supabase = url && key ? createClient(url, key) : null
export const brewsEnabled = supabase !== null

export interface Brew {
  name: string
  url: string
  isVideo: boolean
}

const VIDEO_EXT = /\.(mp4|mov|webm)$/i

export async function listBrews(): Promise<Brew[]> {
  if (!supabase) return []
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .list('', { limit: 100, sortBy: { column: 'created_at', order: 'desc' } })
  if (error) throw error
  return data
    .filter((file) => file.id) // folders have no id
    .map((file) => ({
      name: file.name,
      url: supabase.storage.from(BUCKET).getPublicUrl(file.name).data.publicUrl,
      isVideo: VIDEO_EXT.test(file.name),
    }))
}

/** Returns an error message to show, or null on success. */
export async function uploadBrew(file: File): Promise<string | null> {
  if (!supabase) return 'Uploads aren’t set up yet.'
  if (file.type && !ACCEPT.split(',').includes(file.type)) return 'That has to be a photo or a video.'
  if (file.size > MAX_BYTES) return 'That’s too big — keep it under 25 MB (a few seconds of video).'

  const ext = file.name.split('.').pop()?.toLowerCase() || 'bin'
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(name, file, { contentType: file.type || undefined, upsert: false })
  if (!error) return null
  // Supabase reports the count cap as a row-level-security refusal.
  if (/row-level security|policy/i.test(error.message)) return 'The wall is full for now — ask whoever runs this site to clear some space.'
  return `Upload failed: ${error.message}`
}

/** Returns an error message to show, or null on success. */
export async function deleteBrew(name: string): Promise<string | null> {
  if (!supabase) return 'Uploads aren’t set up yet.'
  const { data, error } = await supabase.storage.from(BUCKET).remove([name])
  if (error) return `Couldn’t delete it: ${error.message}`
  // Without a delete policy Supabase quietly removes nothing.
  if (!data.length) return 'Couldn’t delete it — deleting isn’t allowed.'
  return null
}
