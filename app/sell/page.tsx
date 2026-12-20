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
  const [videoType, setVideoType] = useState<"upload" | "tiktok" | "youtube">("upload");
  const [isLogin, setIsLogin] = useState(false);

  useEffect(() => {
    fetch(`${SUPABASE_URL}/rest/v1/categories?select=id,name&active=eq.true&order=sort_order.asc`, { headers: { apikey: SUPABASE_KEY } })
      .then(r => r.ok ? r.json() : []).then(setCategories).catch(() => setCategories([]));
  }, []);

  async function register(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setStatus("");
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") || "");
    const password = String(form.get("password") || "");
    const businessName = String(form.get("business_name") || "").trim();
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
        const existing = await fetch(`${SUPABASE_URL}/rest/v1/sellers?select=id&owner_id=eq.${userId}&limit=1`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` } });
        const rows = await existing.json();
        if (!existing.ok || !rows[0]?.id) throw new Error("No seller application was found for this account. Register your boutique first.");
        setSession({ token, userId }); setSellerId(rows[0].id);
        setStatus("Signed in. You can submit new seller videos for review."); setBusy(false); return;
      }
      const profile = {
        owner_id: userId, business_name: businessName, slug,
        description: String(form.get("description") || ""),
        category_id: String(form.get("category_id") || "") || null,
        whatsapp: String(form.get("whatsapp") || "").replace(/[^0-9]/g, ""),
        location_name: String(form.get("location_name") || ""),
        district: String(form.get("district") || ""),
        city: "Kampala", status: "pending", verified: false
      };
      const saved = await fetch(`${SUPABASE_URL}/rest/v1/sellers`, {
        method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=representation" },
        body: JSON.stringify(profile)
      });
      const savedData = await saved.json();
      if (!saved.ok) throw new Error(savedData.message || savedData.details || "Account created, but seller profile could not be saved.");
      setSession({ token, userId }); setSellerId(savedData[0]?.id || "");
      setStatus("Seller application submitted. Your store is pending review. You can now submit a video for review.");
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
    </form> : <form className="seller-form" onSubmit={submitVideo}>
      <h2>Submit a seller video</h2><p className="form-note">Your application is registered. You can submit a video while your store is reviewed.</p>
      <div className="video-source-tabs"><button type="button" className={videoType === "upload" ? "selected" : ""} onClick={() => setVideoType("upload")}>Upload video</button><button type="button" className={videoType === "tiktok" ? "selected" : ""} onClick={() => setVideoType("tiktok")}>TikTok link</button><button type="button" className={videoType === "youtube" ? "selected" : ""} onClick={() => setVideoType("youtube")}>YouTube link</button></div>
      <label>Video title<input name="title" placeholder="e.g. New arrivals this week"/></label>
      <label>Caption<textarea name="caption" rows={2} placeholder="Describe what customers are seeing"/></label>
      {videoType === "upload" ? <label>Video file<input name="video" type="file" accept="video/mp4,video/quicktime,video/webm"/></label> : <label>Public video URL<input name="source_url" type="url" required placeholder={videoType === "tiktok" ? "https://www.tiktok.com/..." : "https://www.youtube.com/..."}/></label>}
      <label className="rights-check"><input type="checkbox" name="rights" required/> I own this video or have permission to submit and display it on ZURI.</label>
      <button className="orange-button form-submit" disabled={busy}>{busy ? "Submitting..." : "Submit video for review ↗"}</button>
    </form>}
    {status && <p className="seller-status" role="status">{status}</p>}
    <footer className="market-footer"><a className="brandmark" href="/">ZURI<span>.</span></a><p>Ugandan fashion. Easier to discover.</p><span>© 2026 ZURI</span></footer>
  </main>;
}
