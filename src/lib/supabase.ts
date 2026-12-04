import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  old_price?: number | null;
  description?: string | null;
  variants?: string[];
  image_url?: string | null;
  is_offer: boolean;
  is_new: boolean;
  is_bestseller: boolean;
  in_stock: boolean;
  created_at?: string;
}