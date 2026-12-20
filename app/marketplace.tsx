"use client";

import { useMemo, useState } from "react";

type Category = { id: string; name: string; slug: string };
type Seller = {
  id: string; business_name: string; slug: string; description?: string | null;
  category_id?: string | null; whatsapp?: string | null; location_name?: string | null;
  district?: string | null; city?: string | null; delivery_available?: boolean;
  price_min?: number | null; price_max?: number | null; currency?: string; verified?: boolean;
};
type Product = {
  id: string; seller_id: string; category_id?: string | null; name: string;
  description?: string | null; price: number; sizes?: string[]; colors?: string[];
  stock_status?: string; image_urls?: string[];
};
type Video = { id: string; seller_id: string; product_id?: string | null; title?: string | null; source_type: string; source_url?: string | null; signed_url?: string; caption?: string | null };

const money = (value: number) => new Intl.NumberFormat("en-UG", { maximumFractionDigits: 0 }).format(value);
const location = (s: Seller) => [s.location_name, s.district, s.city].filter(Boolean).join(", ");
const videoLink = (v: Video) => v.source_url || v.signed_url || "#";
const embedUrl = (v: Video) => {
  if (!v.source_url) return null;
  try {
    const url = new URL(v.source_url);
    if (v.source_type === "youtube_embed") {
      const id = url.hostname.includes("youtu.be")
        ? url.pathname.split("/").filter(Boolean)[0]
        : url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop();
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (v.source_type === "tiktok_embed") {
      const parts = url.pathname.split("/video/");
      const id = parts[1]?.split("/")[0];
      return id ? `https://www.tiktok.com/player/v1/${id}` : null;
    }
  } catch { return null; }
  return null;
};

export default function Marketplace({ categories, sellers, products, videos }: {
  categories: Category[]; sellers: Seller[]; products: Product[]; videos: Video[];
}) {
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("all");
  const [district, setDistrict] = useState("all");
  const [maxPrice, setMaxPrice] = useState("all");
  const [tab, setTab] = useState<"items" | "stores" | "videos">("items");
  const sellerById = useMemo(() => new Map(sellers.map(s => [s.id, s])), [sellers]);
  const districts = useMemo(() => Array.from(new Set(sellers.map(s => s.district).filter(Boolean) as string[])).sort(), [sellers]);
  const filteredProducts = useMemo(() => products.filter(p => {
    const s = sellerById.get(p.seller_id);
    const q = term.trim().toLowerCase();
    const matchesText = !q || [p.name, p.description, s?.business_name, location(s || {} as Seller)].some(x => String(x || "").toLowerCase().includes(q));
    const matchesCategory = category === "all" || p.category_id === category || s?.category_id === category;
    const matchesDistrict = district === "all" || s?.district === district;
    const matchesPrice = maxPrice === "all" || p.price <= Number(maxPrice);
    return !!s && matchesText && matchesCategory && matchesDistrict && matchesPrice;
  }), [products, sellerById, term, category, district, maxPrice]);
  const filteredSellers = useMemo(() => sellers.filter(s => {
    const q = term.trim().toLowerCase();
    return (!q || [s.business_name, s.description, location(s)].some(x => String(x || "").toLowerCase().includes(q)))
      && (category === "all" || s.category_id === category)
      && (district === "all" || s.district === district)
      && (maxPrice === "all" || (s.price_min != null && s.price_min <= Number(maxPrice)));
  }), [sellers, term, category, district, maxPrice]);
  const filteredVideos = videos.filter(v => {
    const s = sellerById.get(v.seller_id);
    return !!s && (!term || [v.title, v.caption, s.business_name].some(x => String(x || "").toLowerCase().includes(term.toLowerCase())));
  });
  const categoryName = (id?: string | null) => categories.find(c => c.id === id)?.name || "Local seller";
  const whatsappLink = (number?: string | null) => number ? `https://wa.me/${number.replace(/\\D/g, "")}` : null;

  return <main className="marketplace">
    <div className="topline"><span>ZURI — THE UGANDAN FASHION MARKETPLACE</span><span>Discover local. Wear original.</span></div>
    <header className="market-nav">
      <a className="brandmark" href="/">ZURI<span>.</span></a>
      <nav><a href="#browse">Shop</a><a href="#stores">Boutiques</a><a href="#videos">Videos</a></nav>
      <a className="seller-cta" href="/sell">Become a seller <span>↗</span></a>
    </header>

    <section className="market-hero">
      <div className="hero-copy">
        <p className="kicker">UGANDAN STYLE, ALL IN ONE PLACE</p>
        <h1>Your style.<br/><em>Your city.</em><br/>Your ZURI.</h1>
        <p className="hero-desc">Find clothes, shoes, accessories and gifts from independent boutiques and brands across Uganda.</p>
        <a className="orange-button" href="#browse">Explore the marketplace <span>↗</span></a>
      </div>
      <div className="hero-side">
        <div className="hero-shape"><span>DISCOVER<br/>LOCAL STYLE</span><b>Z.</b></div>
        <p>One marketplace.<br/>Many ways to find your fit.</p>
      </div>
    </section>

    <section className="search-panel" id="browse">
      <label className="searchbox"><span>⌕</span><input value={term} onChange={e => setTerm(e.target.value)} placeholder="Search clothes, shoes, boutiques, gifts..." aria-label="Search items and boutiques"/></label>
      <div className="filter-row">
        <label>Category<select value={category} onChange={e => setCategory(e.target.value)}><option value="all">All categories</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Location<select value={district} onChange={e => setDistrict(e.target.value)}><option value="all">All locations</option>{districts.map(d => <option key={d} value={d}>{d}</option>)}</select></label>
        <label>Maximum price<select value={maxPrice} onChange={e => setMaxPrice(e.target.value)}><option value="all">Any price</option><option value="25000">UGX 25,000</option><option value="50000">UGX 50,000</option><option value="100000">UGX 100,000</option><option value="250000">UGX 250,000</option><option value="500000">UGX 500,000</option></select></label>
        <button className="clear-filters" onClick={() => { setTerm(""); setCategory("all"); setDistrict("all"); setMaxPrice("all"); }}>Clear filters</button>
      </div>
    </section>

    <section className="browse-section" id="stores">
      <div className="section-title"><div><p className="kicker">BROWSE YOUR WAY</p><h2>What are you looking for?</h2></div><span className="count">{sellers.length} approved stores · {products.length} listed items</span></div>
      <div className="category-tiles">
        {categories.map((c, i) => <button key={c.id} onClick={() => { setCategory(c.id); setTab("items"); }} className="category-tile"><span className="tile-index">0{i + 1}</span><b>{c.name}</b><span className="tile-arrow">↗</span></button>)}
      </div>
    </section>

    <section className="results-section">
      <div className="results-head"><div><p className="kicker">THE ZURI DIRECTORY</p><h2>Explore the marketplace</h2></div><div className="tabs" role="tablist"><button className={tab === "items" ? "active" : ""} onClick={() => setTab("items")}>Items ({filteredProducts.length})</button><button className={tab === "stores" ? "active" : ""} onClick={() => setTab("stores")}>Stores ({filteredSellers.length})</button><button className={tab === "videos" ? "active" : ""} onClick={() => setTab("videos")}>Videos ({filteredVideos.length})</button></div></div>

      {tab === "items" && (filteredProducts.length ? <div className="item-grid">{filteredProducts.map(p => {
        const s = sellerById.get(p.seller_id)!;
        return <article className="item-card" key={p.id}><div className="item-photo">{p.image_urls?.[0] ? <img src={p.image_urls[0]} alt={p.name}/> : <div className="no-photo">Seller photo<br/>not uploaded</div>}<span className="stock">{p.stock_status === "sold_out" ? "SOLD OUT" : "LOCAL FIND"}</span></div><div className="item-info"><span className="item-category">{categoryName(p.category_id)}</span><h3>{p.name}</h3><p>{s.business_name} · {location(s) || "Uganda"}</p><b>UGX {money(p.price)}</b>{whatsappLink(s.whatsapp) && <a className="contact-link" href={whatsappLink(s.whatsapp)!} target="_blank" rel="noreferrer">Contact seller ↗</a>}</div></article>;
      })}</div> : <div className="empty-state"><b>No listed items match those filters yet.</b><p>As verified boutiques join ZURI and submit real inventory, their items will appear here.</p><a href="/sell">Are you a seller? Join ZURI ↗</a></div>)}

      {tab === "stores" && (filteredSellers.length ? <div className="store-grid">{filteredSellers.map(s => <article className="store-card" key={s.id}><div className="store-monogram">{s.business_name.slice(0,1).toUpperCase()}</div><div><span className="item-category">{categoryName(s.category_id)}</span><h3>{s.business_name}{s.verified && <span className="verified"> ✓</span>}</h3><p>{location(s) || "Uganda"}{s.delivery_available ? " · Delivery available" : ""}</p>{s.price_min != null && <small>From UGX {money(s.price_min)}{s.price_max != null ? ` – ${money(s.price_max)}` : ""}</small>}</div>{whatsappLink(s.whatsapp) && <a className="contact-link" href={whatsappLink(s.whatsapp)!} target="_blank" rel="noreferrer">Contact ↗</a>}</article>)}</div> : <div className="empty-state"><b>No approved boutiques to show yet.</b><p>We are opening ZURI to real Ugandan sellers. Shops appear here after review and approval.</p><a href="/sell">Register your boutique ↗</a></div>)}

      {tab === "videos" && (filteredVideos.length ? <div className="video-grid">{filteredVideos.map(v => <article className="video-card" key={v.id}><div className="video-frame">{v.signed_url ? <video controls playsInline preload="metadata" src={v.signed_url}/> : embedUrl(v) ? <iframe src={embedUrl(v)!} title={v.title || "Seller video"} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen/> : <a href={videoLink(v)} target="_blank" rel="noreferrer">▶<span>Open seller video</span></a>}</div><p>{sellerById.get(v.seller_id)?.business_name}</p><b>{v.title || v.caption || "Seller video"}</b></article>)}</div> : <div className="empty-state"><b>Seller videos will appear here.</b><p>Only videos submitted by sellers or authorised for ZURI will be shown. TikTok and YouTube links are both supported.</p><a href="/sell">Submit your shop and videos ↗</a></div>)}
    </section>

    <section className="seller-band"><div><p className="kicker">FOR UGANDAN BUSINESSES</p><h2>Put your products<br/><em>where customers are looking.</em></h2><p>Create a store, list your real products and share videos of your latest collections.</p></div><a className="orange-button" href="/sell">Start your seller application ↗</a></section>
    <footer className="market-footer"><a className="brandmark" href="/">ZURI<span>.</span></a><p>Ugandan fashion. Easier to discover.</p><span>© 2026 ZURI</span></footer>
  </main>;
}
