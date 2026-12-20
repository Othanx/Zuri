import Marketplace from "./marketplace";

type Row = Record<string, any>;

async function loadRows(table: string, query: string): Promise<Row[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  try {
    const response = await fetch(`${url}/rest/v1/${table}?${query}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: 60 },
    });
    if (!response.ok) return [];
    return await response.json();
  } catch {
    return [];
  }
}

export default async function Home() {
  const [categories, sellers, products, videos] = await Promise.all([
    loadRows("categories", "select=id,name,slug&active=eq.true&order=sort_order.asc"),
    loadRows("sellers", "select=id,business_name,slug,description,category_id,whatsapp,location_name,district,city,delivery_available,price_min,price_max,currency,verified&status=eq.approved&order=business_name.asc"),
    loadRows("products", "select=id,seller_id,category_id,name,description,price,sizes,colors,stock_status,image_urls&active=eq.true&order=created_at.desc&limit=100"),
    loadRows("product_videos", "select=id,seller_id,product_id,title,source_type,source_url,caption&active=eq.true&moderation_status=eq.approved&rights_confirmed=eq.true&order=created_at.desc&limit=30"),
  ]);
  return <Marketplace categories={categories} sellers={sellers} products={products} videos={videos} />;
}
