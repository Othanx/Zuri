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
  const [categories, sellers, products, rawVideos] = await Promise.all([
    loadRows("categories", "select=id,name,slug&active=eq.true&order=sort_order.asc"),
    loadRows("sellers", "select=id,business_name,slug,description,category_id,whatsapp,location_name,district,city,delivery_available,price_min,price_max,currency,verified&status=eq.approved&order=business_name.asc"),
    loadRows("products", "select=id,seller_id,category_id,name,description,price,sizes,colors,stock_status,image_urls&active=eq.true&order=created_at.desc&limit=100"),
    loadRows("product_videos", "select=id,seller_id,product_id,title,source_type,source_url,caption&active=eq.true&moderation_status=eq.approved&rights_confirmed=eq.true&order=created_at.desc&limit=30"),
  ]);
  const signedProducts = await Promise.all(products.map(async (product: Row) => {
    const imageUrls = await Promise.all((product.image_urls || []).map(async (path: string) => {
      if (String(path).startsWith("http")) return path;
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/sign/seller-media/${path}`, {
          method: "POST", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""}`, "Content-Type": "application/json" },
          body: JSON.stringify({ expiresIn: 3600 }), next: { revalidate: 60 }
        });
        if (!response.ok) return "";
        const data = await response.json();
        return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1${data.signedURL}`;
      } catch { return ""; }
    }));
    return { ...product, image_urls: imageUrls.filter(Boolean) };
  }));
  const videos = await Promise.all(rawVideos.map(async (video: Row) => {
    if (video.source_type !== "uploaded" || !video.media_path) return video;
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/sign/seller-media/${video.media_path}`, {
        method: "POST", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""}`, "Content-Type": "application/json" },
        body: JSON.stringify({ expiresIn: 3600 }), next: { revalidate: 60 }
      });
      if (!response.ok) return video;
      const data = await response.json();
      return { ...video, signed_url: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1${data.signedURL}` };
    } catch { return video; }
  }));
  return <Marketplace categories={categories as any} sellers={sellers as any} products={signedProducts as any} videos={videos as any} />;
}
