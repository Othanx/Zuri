"use client";

import { useMemo, useState } from "react";
import {
  Search, ShoppingBag, Bell, Menu, X, Heart, Play, ArrowRight, ChevronRight,
  SlidersHorizontal, Star, BadgeCheck, MapPin, Plus, Minus, Trash2, House,
  Compass, Clapperboard, Package, UserRound, Sparkles, Grid2X2, Shirt,
  Footprints, Watch, BriefcaseBusiness, Baby, Dumbbell, Flower2, MessageCircle,
  Share2, Bookmark, Check, Truck, CircleUserRound
} from "lucide-react";

type Product = { id:number; name:string; brand:string; price:number; oldPrice?:number; category:string; image:string; rating:number; badge?:string; sizes:string[] };
const products: Product[] = [
  {id:1,name:"Linen blend co-ord set",brand:"Mila Studio",price:145000,oldPrice:180000,category:"Women",image:"https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=900&q=85",rating:4.9,badge:"BESTSELLER",sizes:["S","M","L"]},
  {id:2,name:"Everyday leather sneakers",brand:"Northline",price:189000,category:"Shoes",image:"https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=85",rating:4.8,sizes:["40","41","42","43"]},
  {id:3,name:"Structured mini shoulder bag",brand:"Atelier Nia",price:98000,category:"Bags",image:"https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=900&q=85",rating:4.7,badge:"NEW",sizes:["One size"]},
  {id:4,name:"Relaxed fit cotton shirt",brand:"Common Thread",price:112000,category:"Men",image:"https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=900&q=85",rating:4.9,sizes:["S","M","L","XL"]},
  {id:5,name:"Gold-tone everyday hoops",brand:"Amani Accessories",price:45000,category:"Jewellery",image:"https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=900&q=85",rating:4.6,sizes:["One size"]},
  {id:6,name:"Soft knit weekend set",brand:"Little Sunday",price:89000,category:"Kids",image:"https://images.unsplash.com/photo-1519238263530-99b5f4f4a6b3?w=900&q=85",rating:4.8,sizes:["2-3Y","4-5Y","6-7Y"]},
  {id:7,name:"City-ready crossbody",brand:"Mila Studio",price:126000,category:"Bags",image:"https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=900&q=85",rating:4.7,sizes:["One size"]},
  {id:8,name:"Classic everyday trainers",brand:"Northline",price:165000,category:"Shoes",image:"https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?w=900&q=85",rating:4.8,sizes:["39","40","41","42"]},
];
const categories = [
  {name:"Women",icon:Shirt},{name:"Men",icon:UserRound},{name:"Kids",icon:Baby},{name:"Shoes",icon:Footprints},
  {name:"Bags",icon:BriefcaseBusiness},{name:"Jewellery",icon:Watch},{name:"Sportswear",icon:Dumbbell},{name:"Beauty",icon:Flower2},
];
const boutiques = [
  {name:"Mila Studio",tag:"Contemporary womenswear",image:"https://images.unsplash.com/photo-1483985988355-763728e1935b?w=700&q=85",items:"128 pieces"},
  {name:"Northline",tag:"Sneakers & everyday essentials",image:"https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=700&q=85",items:"86 pieces"},
  {name:"Atelier Nia",tag:"Bags, details & accessories",image:"https://images.unsplash.com/photo-1551232864-3f0890e580d9?w=700&q=85",items:"54 pieces"},
];
const money=(n:number)=>"UGX "+n.toLocaleString("en-UG");

export default function Home(){
  const [tab,setTab]=useState("Home");
  const [category,setCategory]=useState("All");
  const [search,setSearch]=useState("");
  const [cart,setCart]=useState<Product[]>([]);
  const [saved,setSaved]=useState<number[]>([]);
  const [activeProduct,setActiveProduct]=useState<Product|null>(null);
  const [size,setSize]=useState("");
  const [notice,setNotice]=useState("");
  const [videoLiked,setVideoLiked]=useState(false);
  const [videoSaved,setVideoSaved]=useState(false);
  const [mobileMenu,setMobileMenu]=useState(false);
  const [sort,setSort]=useState("Featured");
  const filtered=useMemo(()=>products.filter(p=>(category==="All"||p.category===category)&&((p.name+" "+p.brand+" "+p.category).toLowerCase().includes(search.toLowerCase()))).sort((a,b)=>sort==="Price: low to high"?a.price-b.price:sort==="Price: high to low"?b.price-a.price:0),[category,search,sort]);
  const add=(p:Product)=>{setCart(v=>[...v,p]);setActiveProduct(null);setSize("");setNotice("Added to your bag");setTimeout(()=>setNotice(""),2200)};
  const nav=[{name:"Home",icon:House},{name:"Explore",icon:Compass},{name:"Videos",icon:Clapperboard},{name:"Cart",icon:ShoppingBag},{name:"Orders",icon:Package},{name:"Profile",icon:CircleUserRound}];
  return <main className="zuri-app">
    <header className="topbar">
      <button className="mobile-menu icon-button" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Menu">{mobileMenu?<X/>:<Menu/>}</button>
      <button className="brand" onClick={()=>setTab("Home")} aria-label="ZURI home"><img src="/zuri-logo.webp" alt="ZURI"/></button>
      <nav className="desktop-nav">{nav.slice(0,3).map(n=><button key={n.name} className={tab===n.name?"active":""} onClick={()=>setTab(n.name)}>{n.name}</button>)}</nav>
      <div className="top-search"><Search size={17}/><input value={search} onChange={e=>{setSearch(e.target.value);setTab("Explore")}} placeholder="Search outfits, shoes, boutiques..."/><kbd>⌘ K</kbd></div>
      <div className="top-actions"><button className="icon-button" aria-label="Notifications"><Bell size={19}/><i/></button><button className="icon-button bag-action" onClick={()=>setTab("Cart")} aria-label="Shopping bag"><ShoppingBag size={20}/>{cart.length>0&&<b>{cart.length}</b>}</button><button className="profile-chip" onClick={()=>setTab("Profile")}><span>J</span><small>My account</small></button></div>
    </header>
    {mobileMenu&&<div className="mobile-menu-panel">{nav.map(n=><button key={n.name} onClick={()=>{setTab(n.name);setMobileMenu(false)}}><n.icon size={18}/>{n.name}</button>)}</div>}
    <div className="announcement"><span>THE WAY YOU FIND YOUR STYLE</span><b>Discover independent Ugandan fashion.</b><button onClick={()=>setTab("Explore")}>Explore ZURI <ArrowRight size={14}/></button></div>
    <div className="app-body">
      <aside className="sidebar">
        <div className="side-label">DISCOVER</div>
        {nav.map(n=><button key={n.name} className={"side-link "+(tab===n.name?"selected":"")} onClick={()=>setTab(n.name)}><n.icon size={18}/><span>{n.name}</span>{n.name==="Cart"&&cart.length>0&&<em>{cart.length}</em>}</button>)}
        <div className="side-divider"/>
        <div className="side-label">SHOP BY CATEGORY</div>
        {categories.slice(0,6).map(c=><button key={c.name} className="side-link" onClick={()=>{setCategory(c.name);setTab("Explore")}}><c.icon size={17}/><span>{c.name}</span></button>)}
        <div className="side-promo"><Sparkles size={17}/><b>Good style.<br/>Good stories.</b><p>Find the local labels worth knowing.</p><button onClick={()=>setTab("Explore")}>Meet the boutiques <ArrowRight size={13}/></button></div>
        <div className="sidebar-foot">Made for your next look. <span>© ZURI 2026</span></div>
      </aside>
      <section className="content">
        {tab==="Home"&&<div className="home-view">
          <div className="hero">
            <img src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1800&q=90" alt="Fashion editorial"/>
            <div className="hero-shade"/>
            <div className="hero-copy"><span className="eyebrow"><i/> THE NEW SEASON, YOUR WAY</span><h1>Find your<br/><em>own kind</em> of style.</h1><p>Discover fresh looks from Uganda’s independent boutiques and labels.</p><button className="orange-button" onClick={()=>setTab("Explore")}>Shop the collection <ArrowRight size={16}/></button><div className="hero-note">01 <span/> CURATED FOR YOU</div></div>
            <div className="hero-tag"><span>THE ZURI EDIT</span><b>Local labels.<br/>Global energy.</b></div>
          </div>
          <div className="section-heading"><div><span className="eyebrow dark">A GOOD PLACE TO START</span><h2>Shop by category</h2></div><button className="text-link" onClick={()=>setTab("Explore")}>View all categories <ArrowRight size={15}/></button></div>
          <div className="category-row">{categories.map((c,i)=><button key={c.name} className="category-tile" onClick={()=>{setCategory(c.name);setTab("Explore")}}><span className={"category-icon tone-"+i}><c.icon size={22}/></span><b>{c.name}</b><small>Explore</small></button>)}</div>
          <div className="section-heading product-heading"><div><span className="eyebrow dark">THE PIECES EVERYONE LOVES</span><h2>Trending right now</h2></div><button className="text-link" onClick={()=>setTab("Explore")}>Shop all <ArrowRight size={15}/></button></div>
          <ProductGrid items={products.slice(0,4)} saved={saved} onSave={id=>setSaved(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id])} onOpen={p=>setActiveProduct(p)}/>
          <div className="boutique-heading section-heading"><div><span className="eyebrow dark">GOOD THINGS, FROM GOOD PEOPLE</span><h2>Meet the boutiques</h2><p>Independent stores. Distinct points of view.</p></div><button className="text-link" onClick={()=>setTab("Explore")}>Explore boutiques <ArrowRight size={15}/></button></div>
          <BoutiqueGrid/>
          <div className="bottom-banner"><div><span className="eyebrow">YOUR NEXT FAVOURITE IS HERE</span><h2>Style has a new<br/>address.</h2><button className="light-button" onClick={()=>setTab("Explore")}>Explore ZURI <ArrowRight size={15}/></button></div><img src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=900&q=85" alt="Fashion look"/></div>
        </div>}
        {tab==="Explore"&&<div className="explore-view">
          <div className="page-intro"><span className="eyebrow dark">FIND YOUR NEXT FAVOURITE</span><h1>Explore <em>your style.</em></h1><p>Good finds from boutiques and independent labels across Uganda.</p></div>
          <div className="explore-toolbar"><div className="explore-search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="What are you looking for?"/></div><button className="filter-button"><SlidersHorizontal size={16}/> Filters</button><select value={sort} onChange={e=>setSort(e.target.value)}><option>Featured</option><option>Price: low to high</option><option>Price: high to low</option></select></div>
          <div className="explore-cats">{["All","Women","Men","Kids","Shoes","Bags","Jewellery","Sportswear","Beauty"].map(c=><button key={c} className={category===c?"chosen":""} onClick={()=>setCategory(c)}>{c}</button>)}</div>
          <div className="section-heading compact"><div><span className="eyebrow dark">CURATED FOR YOU</span><h2>{category==="All"?"Discover the edit":category}</h2></div><small>{filtered.length} pieces</small></div>
          <ProductGrid items={filtered} saved={saved} onSave={id=>setSaved(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id])} onOpen={p=>setActiveProduct(p)}/>
          <div className="section-heading boutique-heading"><div><span className="eyebrow dark">SHOP THE PEOPLE BEHIND THE PIECES</span><h2>Boutiques to know</h2></div></div><BoutiqueGrid/>
        </div>}
        {tab==="Videos"&&<div className="videos-view"><div className="page-intro"><span className="eyebrow dark">WATCH. DISCOVER. SHOP.</span><h1>The style <em>feed.</em></h1><p>Fresh looks and finds from the boutiques you’ll love.</p></div><div className="video-layout"><div className="video-frame"><img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1000&q=90" alt="Fashion video preview"/><div className="video-gradient"/><button className="play-button"><Play fill="currentColor"/></button><div className="video-caption"><span>@milastudio <BadgeCheck size={14}/></span><b>Easy layers for the days that do it all.</b><small>Meet the new everyday edit. #ZURIstyle</small><button onClick={()=>setTab("Explore")}>Shop this look <ArrowRight size={14}/></button></div><div className="video-actions"><button onClick={()=>setVideoLiked(!videoLiked)}><Heart fill={videoLiked?"#ff6b24":"none"} color={videoLiked?"#ff6b24":"white"}/><small>{videoLiked?"1.3k":"1.2k"}</small></button><button><MessageCircle/><small>84</small></button><button><Share2/><small>Share</small></button><button onClick={()=>setVideoSaved(!videoSaved)}><Bookmark fill={videoSaved?"white":"none"}/><small>Save</small></button></div></div><div className="video-side"><span className="eyebrow dark">MORE TO DISCOVER</span><h3>Featured boutiques</h3>{boutiques.map(b=><div className="video-boutique" key={b.name}><img src={b.image} alt=""/><div><b>{b.name}</b><small>{b.tag}</small></div><ChevronRight size={17}/></div>)}<div className="video-side-note"><Sparkles size={18}/><b>See something you love?</b><p>Shop pieces straight from the video, without losing your place.</p></div></div></div></div>}
        {tab==="Cart"&&<div className="simple-view"><div className="page-intro"><span className="eyebrow dark">YOUR PICKS, ALL TOGETHER</span><h1>Your <em>bag.</em></h1><p>One checkout. Orders organised by boutique.</p></div>{cart.length===0?<Empty title="Your bag is taking a little break." text="Find something you love and it’ll show up here." action={()=>setTab("Explore")}/>:<div className="cart-layout"><div className="cart-list">{cart.map((p,i)=><div className="cart-item" key={i}><img src={p.image} alt=""/><div><b>{p.name}</b><small>{p.brand}</small><strong>{money(p.price)}</strong></div><button onClick={()=>setCart(v=>v.filter((_,idx)=>idx!==i))} aria-label="Remove"><Trash2 size={17}/></button></div>)}</div><div className="checkout-card"><span className="eyebrow dark">ORDER SUMMARY</span><div><span>Subtotal</span><b>{money(cart.reduce((s,p)=>s+p.price,0))}</b></div><div><span>Delivery</span><small>Calculated at checkout</small></div><div className="total"><span>Total</span><b>{money(cart.reduce((s,p)=>s+p.price,0))}</b></div><button className="orange-button full" onClick={()=>setNotice("Checkout preview — payment integration will be connected during backend implementation.")}>Continue to checkout <ArrowRight size={16}/></button><small className="secure-note">Secure checkout · MTN MoMo · Airtel Money · Visa · Mastercard · Cash on Delivery</small></div></div>}</div>}
        {tab==="Orders"&&<div className="simple-view"><div className="page-intro"><span className="eyebrow dark">EVERYTHING IN ITS PLACE</span><h1>Your <em>orders.</em></h1><p>Track your purchases, boutique by boutique.</p></div><Empty title="No orders just yet." text="When you place an order, updates and delivery details will appear here." action={()=>setTab("Explore")}/></div>}
        {tab==="Profile"&&<div className="simple-view"><div className="page-intro"><span className="eyebrow dark">YOUR ZURI SPACE</span><h1>Your <em>profile.</em></h1><p>Your details, saved pieces and favourite boutiques.</p></div><div className="profile-panel"><div className="profile-avatar">J</div><div><h3>Welcome to ZURI</h3><p>Sign in or create an account to manage your orders, wishlist and details.</p></div><button className="orange-button" onClick={()=>setNotice("Account verification and sign-in will be connected during backend implementation.")}>Sign in / Join ZURI <ArrowRight size={15}/></button></div><div className="profile-shortcuts"><button onClick={()=>setNotice("Your saved pieces will appear here.")}><Heart/> Wishlist <ChevronRight/></button><button onClick={()=>setNotice("Your saved boutiques will appear here.")}><BadgeCheck/> Favourite boutiques <ChevronRight/></button><button onClick={()=>setNotice("Notification preferences will be available in your account.")}><Bell/> Notifications <ChevronRight/></button></div></div>}
      </section>
    </div>
    <nav className="mobile-bottom-nav">{nav.map(n=><button key={n.name} className={tab===n.name?"active":""} onClick={()=>setTab(n.name)}><n.icon size={20}/><small>{n.name}</small>{n.name==="Cart"&&cart.length>0&&<i/>}</button>)}</nav>
    {notice&&<div className="toast"><Check size={17}/>{notice}</div>}
    {activeProduct&&<div className="modal-backdrop" onClick={()=>setActiveProduct(null)}><div className="product-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setActiveProduct(null)}><X/></button><img src={activeProduct.image} alt={activeProduct.name}/><div className="modal-info"><span className="eyebrow dark">{activeProduct.brand}</span><h2>{activeProduct.name}</h2><div className="modal-rating"><Star size={14} fill="#ff9b38" color="#ff9b38"/> {activeProduct.rating} · Verified boutique</div><h3>{money(activeProduct.price)}</h3><p>Thoughtfully selected by {activeProduct.brand}. Available while stocks last.</p><b className="size-label">Select a size</b><div className="size-options">{activeProduct.sizes.map(s=><button key={s} className={size===s?"picked":""} onClick={()=>setSize(s)}>{s}</button>)}</div><button className="orange-button full" disabled={!size} onClick={()=>add(activeProduct)}>Add to bag <ShoppingBag size={16}/></button><small className="modal-foot"><Truck size={14}/> Delivery fee shown at checkout</small></div></div></div>}
  </main>;
}
function ProductGrid({items,saved,onSave,onOpen}:{items:Product[];saved:number[];onSave:(id:number)=>void;onOpen:(p:Product)=>void}){
 return <div className="product-grid">{items.map(p=><article className="product-card" key={p.id}><button className="product-image" onClick={()=>onOpen(p)}><img src={p.image} alt={p.name}/>{p.badge&&<span className="product-badge">{p.badge}</span>}</button><button className={"save-button "+(saved.includes(p.id)?"saved":"")} onClick={()=>onSave(p.id)} aria-label="Save product"><Heart size={17} fill={saved.includes(p.id)?"currentColor":"none"}/></button><div className="product-meta"><span>{p.brand}</span><span><Star size={12} fill="#ff9b38" color="#ff9b38"/> {p.rating}</span></div><button className="product-name" onClick={()=>onOpen(p)}>{p.name}</button><div className="product-price">{money(p.price)} {p.oldPrice&&<del>{money(p.oldPrice)}</del>}</div></article>)}</div>
}
function BoutiqueGrid(){return <div className="boutique-grid">{boutiques.map((b,i)=><article className="boutique-card" key={b.name}><img src={b.image} alt={b.name}/><div className="boutique-card-info"><div><b>{b.name} <BadgeCheck size={14} fill="#ff6b24" color="#ff6b24"/></b><small>{b.tag}</small><span>{b.items}</span></div><button aria-label={"Visit "+b.name}><ArrowRight size={17}/></button></div></article>)}</div>}
function Empty({title,text,action}:{title:string;text:string;action:()=>void}){return <div className="empty-state"><span><ShoppingBag size={24}/></span><h2>{title}</h2><p>{text}</p><button className="orange-button" onClick={action}>Explore the edit <ArrowRight size={15}/></button></div>}
