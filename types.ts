export type ProductVariant = {
  id: string;
  sku: string;
  size: string;
  color: string;
  stock_quantity: number;
  price_override_paise?: number | null;
  is_active: boolean;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  category_slug: string;
  description: string;
  fit: string;
  fabric: string;
  care: string;
  pattern?: string;
  tags?: string[];
  size_chart?: Array<{ size: string; measurements: Record<string, string | number> }>;
  price_paise: number;
  compare_at_paise: number | null;
  images: string[];
  is_new: boolean;
  is_best_seller: boolean;
  is_featured: boolean;
  variants: ProductVariant[];
};

export type CartLine = {
  product: Product;
  variant: ProductVariant;
  quantity: number;
};
