"use client";

import { FormEvent, useEffect, useState } from "react";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

type Category = { id: string; name: string };
export default function SellPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [session, setSession] = useState<{ token: string; userId: string } | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [sellerId, setSellerId] = useState("");
  const [sellerStatus, setSellerStatus] = useState("pending");
  const [videoType, setVideoType] = useState<"upload" | "tiktok" | "youtube">("upload");
  const [isLogin, setIsLogin] = useState(false);

  useEffect(() => {
    fetch(`${SUPABASE_URL}/rest/v1/categories?select=id,name&active=eq.true&order=sort_order.asc`, { headers: { apikey: SUPABASE_KEY } })
      .then(r => r.ok ? r.json() : []).then(setCategories).catch(() => setCategories([]));
    const saved = localStorage.getItem("zuri-seller-session");
    if (saved) {
      try {
        const value = JSON.parse(saved);
        if (value.token && value.userId) {
          fetch(`${SUPABASE_URL}/rest/v1/sellers?select=id,status&owner_id=eq.${value.userId}&limit=1`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${value.token}` } })
            .then(r => r.ok ? r.json() : []).then(rows => {
              if (rows[0]?.id) { setSession(value); setSellerId(rows[0].id); setSellerStatus(rows[0].status || "pending"); }
              else localStorage.removeItem("zuri-seller-session");
            }).catch(() => localStorage.removeItem("zuri-seller-session"));
        }
      } catch { localStorage.removeItem("zuri-seller-session"); }
    }
  }, []);

  async function register(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setStatus("");
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") || "");
    const password = String(form.get("password") || "");
    const businessName = String(form.get("business_name") || "").trim();
    const draft = {
      business_name: businessName,
      description: String(form.get("description") || ""),
      category_id: String(form.get("category_id") || "") || null,
      whatsapp: String(form.get("whatsapp") || "").replace(/[^0-9]/g, ""),
      location_name: String(form.get("location_name") || ""),
      district: String(form.get("district") || ""),
      city: "Kampala"
    };
    if (!isLogin) localStorage.setItem("zuri-seller-draft", JSON.stringify(draft));
    const slug = businessName.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Math.random().toString(36).slice(2, 6);
    try {
      const auth = await fetch(isLogin ? `${SUPABASE_URL}/auth/v1/token?grant_type=password` : `${SUPABASE_URL}/auth/v1/signup`, {
        method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
        body: JSON.stringify(isLogin ? { email, password } : { email, password, data: { business_name: businessName } })
      });
      const authData = await auth.json();
      if (!auth.ok) throw new Error(authData.msg || authData.message || authData.error_description || "Could not create account.");
      const token = authData.access_token;
      const userId = authData.user?.id;
      if (!token || !userId) { setStatus("Your account was created. Check your email to confirm it, then switch to Sign in to continue."); setBusy(false); return; }
      if (isLogin) {
        const existing = await fetch(`${SUPABASE_URL}/rest/v1/sellers?select=id,status&owner_id=eq.${userId}&limit=1`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` } });
        const rows = await existing.json();
        if (!existing.ok) throw new Error("Could not retrieve your seller application.");
        if (rows[0]?.id) {
          setSession({ token, userId }); localStorage.setItem("zuri-seller-session", JSON.stringify({ token, userId }));
          setSellerId(rows[0].id); setSellerStatus(rows[0].status || "pending");
          setStatus("Signed in. Your seller dashboard is ready."); setBusy(false); return;
        }
        const savedDraft = localStorage.getItem("zuri-seller-draft");
        if (!savedDraft) throw new Error("No seller profile was found for this account. Please register your boutique first on this device.");
        const recovered = JSON.parse(savedDraft);
        const recoveredSlug = String(recovered.business_name || "boutique").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Math.random().toString(36).slice(2, 6);
        const created = await fetch(`${SUPABASE_URL}/rest/v1/sellers`, {
          method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify({ ...recovered, owner_id: userId, slug: recoveredSlug, status: "pending", verified: false })
        });
        const createdRows = await created.json();
        if (!created.ok || !createdRows[0]?.id) throw new Error(createdRows.message || "Your account is confirmed, but the saved business profile could not be restored.");
        setSession({ token, userId }); localStorage.setItem("zuri-seller-session", JSON.stringify({ token, userId }));
        setSellerId(createdRows[0].id); setSellerStatus("pending");
        setStatus("Your saved business profile has been restored and submitted for review."); setBusy(false); return;
      }
      const profile = { ...draft, owner_id: userId, slug, status: "pending", verified: false };
      const saved = await fetch(`${SUPABASE_URL}/rest/v1/sellers`, {
        method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=representation" },
        body: JSON.stringify(profile)
      });
      const savedData = await saved.json();
      if (!saved.ok) throw new Error(savedData.message || savedData.details || "Account created, but seller profile could not be saved.");
      setSession({ token, userId }); localStorage.setItem("zuri-seller-session", JSON.stringify({ token, userId }));
      setSellerId(savedData[0]?.id || ""); setSellerStatus("pending");
      setStatus("Seller application submitted. Your store is pending review. You can now submit a video for review.");
    } catch (err) { setStatus(err instanceof Error ? err.message : "Something went wrong."); }
    setBusy(false);
  }

  async function submitProduct(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!session || !sellerId || sellerStatus !== "approved") return;
    setBusy(true); setStatus("");
    const form = new FormData(e.currentTarget);
    try {
      const image = form.get("image") as File;
      if (!image || !image.size) throw new Error("Choose a product photo.");
      if (image.size > 10 * 1024 * 1024) throw new Error("Product photo must be 10 MB or smaller.");
      const path = `${session.userId}/products/${Date.now()}-${image.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
      const upload = await fetch(`${SUPABASE_URL}/storage/v1/object/seller-media/${path}`, {
        method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.token}`, "Content-Type": image.type || "image/jpeg", "x-upsert": "false" }, body: image
      });
      if (!upload.ok) { const err = await upload.json(); throw new Error(err.message || "Product photo upload failed."); }
      const payload = {
        seller_id: sellerId, name: String(form.get("name") || "").trim(),
        description: String(form.get("description") || ""), category_id: String(form.get("category_id") || "") || null,
        price: Number(form.get("price")), sizes: String(form.get("sizes") || "").split(",").map(x => x.trim()).filter(Boolean),
        colors: String(form.get("colors") || "").split(",").map(x => x.trim()).filter(Boolean), image_urls: [path],
        stock_status: String(form.get("stock_status") || "available"), active: true
      };
      const saved = await fetch(`${SUPABASE_URL}/rest/v1/products`, {
        method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.token}`, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(payload)
      });
      if (!saved.ok) { const err = await saved.json(); throw new Error(err.message || err.details || "Product could not be saved."); }
      setStatus("Product submitted successfully and is now listed in your approved store.");
      (e.currentTarget as HTMLFormElement).reset();
    } catch (err) { setStatus(err instanceof Error ? err.message : "Something went wrong."); }
    setBusy(false);
  }

  async function submitVideo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!session || !sellerId) return;
    setBusy(true); setStatus("");
    const form = new FormData(e.currentTarget);
    const rights = form.get("rights") === "on";
    if (!rights) { setStatus("Please confirm that you own this video or have permission to submit it."); setBusy(false); return; }
    try {
      const kind = videoType;
      let payload: Record<string, unknown> = {
        seller_id: sellerId, title: String(form.get("title") || ""),
        caption: String(form.get("caption") || ""), rights_confirmed: true,
        moderation_status: "pending", active: true
      };
      if (kind === "upload") {
        const file = form.get("video") as File;
        if (!file || !file.size) throw new Error("Choose a video file first.");
        if (file.size > 50 * 1024 * 1024) throw new Error("Video must be 50 MB or smaller.");
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const path = `${session.userId}/${Date.now()}-${safeName}`;
        const upload = await fetch(`${SUPABASE_URL}/storage/v1/object/seller-media/${path}`, {
          method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.token}`, "Content-Type": file.type || "video/mp4", "x-upsert": "false" }, body: file
        });
        if (!upload.ok) { const err = await upload.json(); throw new Error(err.message || "Video upload failed."); }
        payload.source_type = "uploaded"; payload.media_path = path;
      } else {
        const url = String(form.get("source_url") || "").trim();
        if (!/^https:\/\/(www\.)?(tiktok\.com|youtube\.com|youtu\.be)\//i.test(url)) throw new Error("Enter a valid public TikTok or YouTube URL.");
        payload.source_type = kind === "tiktok" ? "tiktok_embed" : "youtube_embed";
        payload.source_url = url;
      }
      const response = await fetch(`${SUPABASE_URL}/rest/v1/product_videos`, {
        method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.token}`, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) { const err = await response.json(); throw new Error(err.message || err.details || "Video submission failed."); }
      setStatus("Video submitted for moderation. It will appear publicly only after approval.");
      (e.currentTarget as HTMLFormElement).reset();
    } catch (err) { setStatus(err instanceof Error ? err.message : "Something went wrong."); }
    setBusy(false);
  }

  return <main className="seller-page">
    <header className="seller-page-nav"><a className="brandmark" href="/">ZURI<span>.</span></a><a href="/">Back to marketplace ←</a></header>
    <section className="seller-intro"><p className="kicker">SELL ON ZURI</p><h1>Your shop deserves<br/><em>to be discovered.</em></h1><p>Create a seller account, register your boutique and submit real products and videos. Every seller profile and video is reviewed before public listing.</p></section>
    {!session ? <form className="seller-form" onSubmit={register}>
      <h2>{isLogin ? "Seller sign in" : "Register your boutique"}</h2><p className="form-note">{isLogin ? "Sign in with the account you used to apply to ZURI." : "Create your seller login and submit your business details."}</p>
      {!isLogin && <><label>Business / brand name<input name="business_name" required minLength={2} placeholder="e.g. Your Boutique"/></label>
      <label>Business category<select name="category_id" defaultValue=""><option value="">Choose a category</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Short description<textarea name="description" rows={3} placeholder="What do you sell?"/></label>
      <div className="form-columns"><label>WhatsApp number<input name="whatsapp" required placeholder="2567XXXXXXXX"/></label><label>District / area<input name="district" placeholder="e.g. Kampala"/></label></div>
      <label>Specific location<input name="location_name" placeholder="e.g. Wandegeya, Shop A16"/></label>
      <div className="form-divider"/></>}
      {!isLogin && <h3>Seller account</h3>}
      <label>Email address<input name="email" type="email" required placeholder="you@example.com"/></label>
      <label>Password<input name="password" type="password" required minLength={8} placeholder="At least 8 characters"/></label>
      <button className="orange-button form-submit" disabled={busy}>{busy ? "Please wait..." : isLogin ? "Sign in ↗" : "Create seller account ↗"}</button>
      <p className="form-footnote">{isLogin ? "Use the email and password from your seller registration." : "Your seller application starts as pending. Public listings are only visible after approval."}</p>
      <button type="button" className="switch-auth" onClick={() => setIsLogin(!isLogin)}>{isLogin ? "New to ZURI? Register your boutique" : "Already applied? Sign in"}</button>
    </form> : <div className="seller-form">
      <h2>Seller dashboard</h2><p className="form-note">Your store status: <strong>{sellerStatus}</strong>. {sellerStatus === "approved" ? "You can now list products and submit videos." : "Your store is awaiting approval. You can submit videos for review while you wait."}</p>{sellerStatus === "approved" && <form className="product-form" onSubmit={submitProduct}><h3>Add a product</h3><label>Product name<input name="name" required placeholder="e.g. Linen two-piece set"/></label><label>Description<textarea name="description" rows={2}/></label><div className="form-columns"><label>Category<select name="category_id" defaultValue=""><option value="">Choose category</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Price in UGX<input name="price" type="number" min="0" required placeholder="85000"/></label></div><div className="form-columns"><label>Sizes<input name="sizes" placeholder="S, M, L, XL"/></label><label>Colours<input name="colors" placeholder="Black, cream"/></label></div><div className="form-columns"><label>Availability<select name="stock_status"><option value="available">Available</option><option value="limited">Limited</option><option value="made_to_order">Made to order</option><option value="sold_out">Sold out</option></select></label><label>Product photo<input name="image" type="file" accept="image/jpeg,image/png,image/webp" required/></label></div><button className="orange-button form-submit" disabled={busy}>{busy ? "Saving..." : "Add product ↗"}</button></form>}
      <form className="video-submission-form" onSubmit={submitVideo}>
      <div className="video-source-tabs"><button type="button" className={videoType === "upload" ? "selected" : ""} onClick={() => setVideoType("upload")}>Upload video</button><button type="button" className={videoType === "tiktok" ? "selected" : ""} onClick={() => setVideoType("tiktok")}>TikTok link</button><button type="button" className={videoType === "youtube" ? "selected" : ""} onClick={() => setVideoType("youtube")}>YouTube link</button></div>
      <label>Video title<input name="title" placeholder="e.g. New arrivals this week"/></label>
      <label>Caption<textarea name="caption" rows={2} placeholder="Describe what customers are seeing"/></label>
      {videoType === "upload" ? <label>Video file<input name="video" type="file" accept="video/mp4,video/quicktime,video/webm"/></label> : <label>Public video URL<input name="source_url" type="url" required placeholder={videoType === "tiktok" ? "https://www.tiktok.com/..." : "https://www.youtube.com/..."}/></label>}
      <label className="rights-check"><input type="checkbox" name="rights" required/> I own this video or have permission to submit and display it on ZURI.</label>
      <button className="orange-button form-submit" disabled={busy}>{busy ? "Submitting..." : "Submit video for review ↗"}</button>
      </form>
    </div>}
    {status && <p className="seller-status" role="status">{status}</p>}
    <footer className="market-footer"><a className="brandmark" href="/">ZURI<span>.</span></a><p>Ugandan fashion. Easier to discover.</p><span>© 2026 ZURI</span></footer>
  </main>;
}
