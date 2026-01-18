import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface Tool {
  id: number;
  title: string;
  description: string;
  detail_content: string;
  price: string;
  image_url: string;
  video_url: string;
  button_text: string;
  button_url: string;
  display_order: number;
}

// Form data type (without id and display_order for creation)
export type ToolFormData = Omit<Tool, "id" | "display_order">;

// Upload image to Supabase Storage
export async function uploadImage(file: File): Promise<string> {
  const fileExt = file.name.split(".").pop();
  const fileName = `${Date.now()}.${fileExt}`;
  const filePath = fileName;

  const { error } = await supabase.storage
    .from("tools")
    .upload(filePath, file);

  if (error) {
    throw new Error(`画像のアップロードに失敗しました: ${error.message}`);
  }

  const { data } = supabase.storage.from("tools").getPublicUrl(filePath);
  return data.publicUrl;
}

// Delete image from Supabase Storage
export async function deleteImage(imageUrl: string): Promise<void> {
  const fileName = imageUrl.split("/").pop();
  if (!fileName) return;

  await supabase.storage.from("tools").remove([fileName]);
}
