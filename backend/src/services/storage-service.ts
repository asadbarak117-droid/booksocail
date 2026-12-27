import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

const BUCKET_NAME = "book-pdfs";
const SIGNED_URL_EXPIRY_SECONDS = 60;

let supabase: SupabaseClient | null = null;

/**
 * Get or initialize the Supabase client.
 */
function getSupabase(): SupabaseClient {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new AppError(503, "PDF storage is not configured");
  }

  if (!supabase) {
    supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return supabase;
}

/**
 * Upload a PDF file to Supabase Storage.
 * Returns the private storage key, not a public URL.
 */
export async function uploadBookPdf(
  ownerId: string,
  fileBuffer: Buffer,
): Promise<string> {
  if (!ownerId.trim()) {
    throw new AppError(400, "Book owner ID is required");
  }

  if (!fileBuffer.length) {
    throw new AppError(400, "PDF file is empty");
  }

  const client = getSupabase();
  const pdfKey = `${ownerId}/${randomUUID()}.pdf`;

  const { error } = await client.storage
    .from(BUCKET_NAME)
    .upload(pdfKey, fileBuffer, {
      contentType: "application/pdf",
      upsert: false,
      cacheControl: "3600",
    });

  if (error) {
    throw new AppError(502, "Could not upload the PDF file");
  }

  return pdfKey;
}

/**
 * Generate a temporary signed URL for a private PDF.
 */
export async function createBookPdfSignedUrl(pdfKey: string): Promise<string> {
  if (!pdfKey.trim()) {
    throw new AppError(400, "PDF storage key is required");
  }

  const client = getSupabase();

  const { data, error } = await client.storage
    .from(BUCKET_NAME)
    .createSignedUrl(pdfKey, SIGNED_URL_EXPIRY_SECONDS);

  if (error || !data?.signedUrl) {
    throw new AppError(502, "Could not generate the PDF access link");
  }

  return data.signedUrl;
}

/**
 * Delete a PDF file from Supabase Storage.
 */
export async function deleteBookPdf(pdfKey: string): Promise<void> {
  if (!pdfKey.trim()) {
    throw new AppError(400, "PDF storage key is required");
  }

  const client = getSupabase();

  const { error } = await client.storage.from(BUCKET_NAME).remove([pdfKey]);

  if (error) {
    throw new AppError(502, "Could not delete the PDF file");
  }
}
