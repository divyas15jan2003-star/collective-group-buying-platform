import { useEffect, useState } from 'react';
import { Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import { api } from './api';
import { ArrowUpRight, Users, Search, Plus, LogOut, LayoutDashboard, Store, Bell, ShieldCheck, Tag, ChevronRight, MapPin, Loader2, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { PRODUCT_TAXONOMY } from './productTaxonomy';
import { getStates, getDistricts, getTaluks, type LocationOption } from './indiaLocations';

type User = { id:number; username:string; role:string; city:string };
type Product = {id:number; product_name:string; name:string; brand:string; category_name:string};
type Group = {id:number; name:string; product:number; product_name:string; city:string; location_state?:string; location_district?:string; location_taluk?:string; target_count:number; maximum_count:number; interested_count:number; verified_count:number; status:string; joined:boolean; deadline:string|null; requirements:Record<string,string>};
type Offer = {id:number; group:number; group_name:string; seller_name:string; final_price:string; quotation:number};
type Invitation = {id:number; group:number; group_name:string; status:string; seller_name:string};
type Seller = {id:number; business_name:string; username:string; city:string; verified:boolean};
type Quotation = {id:number; invitation:number; group_name:string; seller_name:string; final_price:string; status:string};


const getOpportunityImage = (
  productName: string,
  groupName: string,
  groupId: number
): string => {
  const name = `${productName} ${groupName}`.toLowerCase();
  const index = Math.abs(groupId) || 0;

  const choose = (images: string[]) =>
    images[index % images.length];

  // Smartphones and mobile phones
  if (/\b(iphone|smartphone|smartphones|mobile|mobiles|android|samsung|oneplus|pixel|redmi|xiaomi|vivo|oppo|realme|apple)\b/.test(name)) {
    return choose([
      '/images/opportunities/smartphone-flatlay.jpg',
      '/images/opportunities/smartphone-duo.jpg',
      '/images/opportunities/smartphone-trio.jpg',
      '/images/opportunities/smartphone-hand.jpg',
      '/images/opportunities/smartphone.jpg'
    ]);
  }

  // Motorcycles and scooters
  if (/\b(motorcycle|motorbike|motor cycle|bike|bikes|scooter|scooters|two wheeler|two-wheeler|royal enfield|ktm|yamaha|bajaj|hero motocorp)\b/.test(name)) {
    return choose([
      '/images/opportunities/motorcycle-1.jpg',
      '/images/opportunities/motorcycle-2.jpg',
      '/images/opportunities/bike-sport-1.jpg',
      '/images/opportunities/bike-sport-2.jpg',
      '/images/opportunities/bike-sport-3.jpg'
    ]);
  }

  // Cars, SUVs and sedans
  if (/\b(car|cars|suv|sedan|hatchback|automobile|brezza|nexon|creta|venue|swift|baleno|thar|fortuner|innova|kia|hyundai|tata motors|maruti)\b/.test(name)) {
    return choose([
      '/images/opportunities/suv.jpg',
      '/images/opportunities/car-sedan-1.jpg',
      '/images/opportunities/car-sedan-2.jpg',
      '/images/opportunities/car-suv-1.jpg'
    ]);
  }

  // Beds and mattresses
  if (/\b(bed|beds|queen bed|king bed|mattress|bedroom|wakefit)\b/.test(name)) {
    return choose([
      '/images/opportunities/queen-bed-1.jpg',
      '/images/opportunities/queen-bed-2.jpg',
      '/images/opportunities/bedroom-1.jpg',
      '/images/opportunities/bedroom-2.jpg',
      '/images/opportunities/bedroom-3.jpg'
    ]);
  }

  // Laptops and computers
  if (/\b(laptop|laptops|notebook|macbook|computer|computers|chromebook|thinkpad|dell|lenovo|hp pavilion|asus|acer)\b/.test(name)) {
    return choose([
      '/images/opportunities/laptop-1.jpg',
      '/images/opportunities/laptop-2.jpg',
      '/images/opportunities/laptop-3.jpg'
    ]);
  }

  // Televisions
  if (/\b(tv|television|smart tv|led tv|oled|qled|4k tv)\b/.test(name)) {
    return choose([
      '/images/opportunities/tv-1.jpg',
      '/images/opportunities/tv-2.jpg'
    ]);
  }

  // Refrigerators
  if (/\b(refrigerator|refrigerators|fridge|fridges|double door|side by side fridge)\b/.test(name)) {
    return choose([
      '/images/opportunities/fridge-1.jpg'
    ]);
  }

  // Washing machines
  if (/\b(washing machine|washer|front load|top load|laundry machine)\b/.test(name)) {
    return choose([
      '/images/opportunities/washing-machine-1.jpg',
      '/images/opportunities/washing-machine-2.jpg',
      '/images/opportunities/washing-machine-3.jpg'
    ]);
  }

  // Sofas and seating
  if (/\b(sofa|sofas|couch|couches|recliner|sectional|loveseat)\b/.test(name)) {
    return choose([
      '/images/opportunities/sofa-1.jpg',
      '/images/opportunities/sofa-2.jpg',
      '/images/opportunities/sofa-3.jpg'
    ]);
  }

  // Dining tables and dining furniture
  if (/\b(dining table|dining set|dining furniture|dining room|dining chairs)\b/.test(name)) {
    return choose([
      '/images/opportunities/dining-1.jpg',
      '/images/opportunities/dining-2.jpg'
    ]);
  }

  // Safe neutral fallback for unmatched products
  return '/images/opportunities/product-placeholder.svg';
};

const money=(v:string|number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(v));
const err=(e:any)=>{
 const data=e?.response?.data;
 if(data?.name){
  const messages=Array.isArray(data.name)?data.name:[data.name];
  return messages.join(' ');
 }
 if(data && typeof data==='object'){
  return Object.entries(data).map(([key,value])=>{
   const messages=Array.isArray(value)?value:[value];
   return `${key==='detail'?'':`${key}: `}${messages.join(' ')}`;
  }).join(' ');
 }
 return e?.message||'Something went wrong. Please try again.';
};
function App(){
 const [user,setUser]=useState<User|null>(null); const [mobile,setMobile]=useState(false); const nav=useNavigate();
 const loadMe=async()=>{if(localStorage.getItem('access')){try{const r=await api.get('/me/');setUser(r.data)}catch{setUser(null)}}};
 useEffect(()=>{loadMe()},[]);
 const logout=()=>{localStorage.removeItem('access');localStorage.removeItem('refresh');setUser(null);nav('/')};
 return <div className="app"><header className="topbar"><Link to="/" className="brand"><span className="brand-mark">C</span><span>COLLECTIVE<small>BUY TOGETHER. SAVE TOGETHER.</small></span></Link><nav className={mobile?'nav open':'nav'}><Link to="/explore">Explore groups</Link>{user&&<Link to="/dashboard">Dashboard</Link>}{user?.role==='SELLER'&&<Link to="/seller">Seller workspace</Link>}{user?.role==='ADMIN'&&<Link to="/admin">Admin workspace</Link>}<a href="/#how">How it works</a></nav><div className="top-actions">{user?<><span className="user-chip">{user.username} Â· {user.role}</span><button className="icon-btn" onClick={logout} title="Sign out"><LogOut size={18}/></button></>:<Link className="btn btn-dark" to="/register">Get started <ArrowUpRight size={16}/></Link>}<button className="icon-btn mobile-toggle" onClick={()=>setMobile(!mobile)}>â˜°</button></div></header><Routes><Route path="/" element={<Landing user={user}/>}/><Route path="/login" element={<Auth mode="login" onUser={setUser}/>}/><Route path="/register" element={<Auth mode="register" onUser={setUser}/>}/><Route path="/dashboard" element={<Dashboard user={user}/>}/><Route path="/explore" element={<Explore user={user}/>}/><Route path="/groups/:id" element={<GroupDetail user={user}/>}/><Route path="/seller" element={<SellerWorkspace user={user}/>}/><Route path="/admin" element={<AdminWorkspace user={user}/>}/><Route path="*" element={<Landing user={user}/>}/></Routes><footer><div className="brand"><span className="brand-mark">C</span><span>COLLECTIVE<small>BUY TOGETHER. SAVE TOGETHER.</small></span></div><span>Better buying starts together. <b>Â© 2026 COLLECTIVE</b></span></footer></div>
}
function Landing({user}:{user:User|null}){return <><section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="pulse"/> A smarter way to make big purchases</div><h1>Big purchases.<br/><em>Bigger buying power.</em></h1><p>Bring people with the same wishlist together. Get sellers competing for your business â€” one group, better conversations, transparent offers.</p><div className="hero-buttons"><Link to={user?'/explore':'/register'} className="btn btn-lime">Explore buying groups <ArrowUpRight size={17}/></Link><Link to="/explore" className="text-link">See groups <ChevronRight size={16}/></Link></div><div className="social-proof"><div className="avatar-stack"><i>R</i><i>A</i><i>S</i><i>+</i></div><span><b>One community.</b><br/>More negotiating power.</span></div></div><div className="hero-art"><div className="art-glow"/><div className="car-card"><div className="car-label"><span>HOW GROUP BUYING WORKS</span><span className="live-pill">â— TOGETHER</span></div><div className="product-placeholder hero-product"><Users size={48}/><b>20 buyers. One better conversation.</b></div><div className="car-info"><div><h3>Collective buying power</h3><p>Transparent offers from sellers</p></div><div className="member-count"><b>01</b><small>community</small></div></div></div></div></section><section className="trust-strip"><div><b>01</b><span>No upfront payment to join</span></div><div><b>02</b><span>Verified demand, not empty promises</span></div><div><b>03</b><span>You buy directly from the seller</span></div></section><section className="section" id="how"><div className="section-heading"><div><div className="eyebrow">THE COLLECTIVE EFFECT</div><h2>Better deals are<br/>a team sport.</h2></div><p>Join a group, invite sellers to compete, compare itemised offers and decide independently.</p></div><div className="steps-grid"><article><span>01</span><Users/><h3>Find your people</h3><p>Join buyers looking for the same product in your city.</p></article><article><span>02</span><Store/><h3>Sellers compete</h3><p>Invited sellers submit clear, itemised quotations.</p></article><article><span>03</span><ShieldCheck/><h3>Choose with clarity</h3><p>Compare final prices and terms. Accept only what works for you.</p></article></div></section><section className="category-band"><div><div className="eyebrow">START WITH WHAT YOU NEED</div><h2>One collective.<br/>Everyday categories.</h2></div><div className="category-list"><span>ðŸš— Cars</span><span>ðŸ“± Electronics</span><span>ðŸ  Appliances</span><span>ðŸª‘ Furniture</span></div></section></>}
function Auth({mode,onUser}:{mode:'login'|'register';onUser:(u:User)=>void}){const [form,setForm]=useState({username:'',email:'',password:'',role:'BUYER',city:'Bengaluru',business_name:''});const [error,setError]=useState('');const nav=useNavigate();const change=(e:React.ChangeEvent<HTMLInputElement|HTMLSelectElement>)=>setForm({...form,[e.target.name]:e.target.value});const submit=async(e:React.FormEvent)=>{e.preventDefault();setError('');try{if(mode==='register')await api.post('/auth/register/',form);const r=await api.post('/auth/login/',{username:form.username,password:form.password});localStorage.setItem('access',r.data.access);localStorage.setItem('refresh',r.data.refresh);const me=await api.get('/me/');onUser(me.data);nav('/dashboard')}catch(e){setError(err(e))}};return <main className="auth-wrap"><div className="auth-aside"><div className="eyebrow">YOUR BUYING POWER, TOGETHER</div><h2>Make your next big purchase a group decision.</h2><p>Real buyers. Transparent offers. Your choice, always.</p></div><form className="auth-card" onSubmit={submit}><div className="eyebrow">{mode==='login'?'WELCOME BACK':'JOIN THE COLLECTIVE'}</div><h1>{mode==='login'?'Sign in':'Create your account'}</h1><p className="muted">{mode==='login'?'Pick up where your group left off.':'Start bringing your buying power together.'}</p>{mode==='register'&&<><label>Account type<select name="role" value={form.role} onChange={change}><option value="BUYER">Buyer</option><option value="SELLER">Seller</option></select></label>{form.role==='SELLER'&&<label>Business name<input name="business_name" value={form.business_name} onChange={change} required/></label>}<label>Username<input name="username" value={form.username} onChange={change} required/></label><label>Email<input name="email" type="email" value={form.email} onChange={change} required/></label><label>City<input name="city" value={form.city} onChange={change}/></label></>}{mode==='login'&&<label>Username<input name="username" value={form.username} onChange={change} required/></label>}<label>Password<input name="password" type="password" value={form.password} onChange={change} required minLength={8}/></label>{error&&<div className="error">{error}</div>}<button className="btn btn-dark full">{mode==='login'?'Sign in':'Create account'} <ArrowUpRight size={16}/></button><p className="switch-auth">{mode==='login'?"New to COLLECTIVE? ":'Already a member? '}<Link to={mode==='login'?'/register':'/login'}>{mode==='login'?'Create an account':'Sign in'}</Link></p></form></main>}
function useGroups(){const [groups,setGroups]=useState<Group[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const reload=async()=>{setLoading(true);try{const r=await api.get('/groups/');setGroups(r.data.results||r.data)}catch(e){setError(err(e))}finally{setLoading(false)}};useEffect(()=>{reload()},[]);return {groups,loading,error,reload}}
function Explore({user}:{user:User|null}){const {groups,loading,error,reload}=useGroups();const [search,setSearch]=useState('');const [showCreate,setShowCreate]=useState(false);const filtered=groups.filter(g=>`${g.name} ${g.product_name} ${g.city}`.toLowerCase().includes(search.toLowerCase()));return <main className="page"><div className="page-heading"><div><div className="eyebrow">OPEN BUYING GROUPS</div><h1>Find your collective.</h1><p>Join a group or create one for a product you want to buy.</p></div><div className="heading-actions"><div className="search-box"><Search/><input placeholder="Search product or city..." value={search} onChange={e=>setSearch(e.target.value)}/></div>{user?.role==='BUYER'&&<button className="btn btn-dark" onClick={()=>setShowCreate(!showCreate)}><Plus size={16}/> Create group</button>}</div></div>{showCreate&&<CreateGroup onCreated={()=>{setShowCreate(false);reload()}}/>}{error&&<div className="error">{error}</div>}{loading?<p>Loading groupsâ€¦</p>:<div className="group-grid">{filtered.map(g=><GroupCard key={g.id} g={g} user={user} onJoined={reload}/>)}</div>}{!loading&&!filtered.length&&<div className="empty"><Users/><h3>No groups found</h3><p>{search?'Try another search.':'There are no groups yet. Sign in as a buyer and create the first group.'}</p>{user?.role==='BUYER'&&<button className="btn btn-dark" onClick={()=>setShowCreate(true)}>Create the first group</button>}</div>}</main>}
function CreateGroup({onCreated}:{onCreated:()=>void}){
 const [states,setStates]=useState<LocationOption[]>([]); const [districts,setDistricts]=useState<LocationOption[]>([]); const [taluks,setTaluks]=useState<LocationOption[]>([]);
 const [statesLoading,setStatesLoading]=useState(true); const [districtsLoading,setDistrictsLoading]=useState(false); const [taluksLoading,setTaluksLoading]=useState(false);
 const [locationError,setLocationError]=useState('');
 const [category,setCategory]=useState(''); const [productType,setProductType]=useState(''); const [brand,setBrand]=useState('');
 const [stateCode,setStateCode]=useState(''); const [districtCode,setDistrictCode]=useState(''); const [talukCode,setTalukCode]=useState('');
 const [form,setForm]=useState({name:'',product_model:'',target_count:10,maximum_count:50,deadline:'',requirements:''});
 const [error,setError]=useState(''); const [existing,setExisting]=useState<any>(null); const [busy,setBusy]=useState(false); const [nameEdited,setNameEdited]=useState(false);
 const selectedTaxonomy=PRODUCT_TAXONOMY.find(x=>x.category===category); const productTypes=selectedTaxonomy?Object.keys(selectedTaxonomy.types):[]; const brands=selectedTaxonomy?.types[productType]||[];
 const selectedState=states.find(x=>x.code===stateCode); const selectedDistrict=districts.find(x=>x.code===districtCode); const selectedTaluk=taluks.find(x=>x.code===talukCode);
 useEffect(()=>{getStates().then(setStates).catch(e=>setLocationError(e.message)).finally(()=>setStatesLoading(false))},[]);
 useEffect(()=>{if(!stateCode){setDistricts([]);setDistrictCode('');setTaluks([]);setTalukCode('');return}setDistricts([]);setDistrictCode('');setTaluks([]);setTalukCode('');setDistrictsLoading(true);setLocationError('');getDistricts(stateCode).then(setDistricts).catch(e=>setLocationError(e.message)).finally(()=>setDistrictsLoading(false))},[stateCode]);
 useEffect(()=>{if(!districtCode){setTaluks([]);setTalukCode('');return}setTaluks([]);setTalukCode('');setTaluksLoading(true);setLocationError('');getTaluks(districtCode).then(setTaluks).catch(e=>setLocationError(e.message)).finally(()=>setTaluksLoading(false))},[districtCode]);
 useEffect(()=>{if(brand&&productType&&selectedTaluk&&!nameEdited)setForm(f=>({...f,name:`${brand} ${productType} â€” ${selectedTaluk.name}, ${selectedDistrict?.name||''} buyers`}))},[brand,productType,talukCode,districtCode,nameEdited]);
 const submit=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);setError('');setExisting(null);try{
   await api.post('/groups/',{name:form.name||`${brand} ${productType} â€” ${selectedTaluk?.name}, ${selectedDistrict?.name} buyers`,category,product_type:productType,brand,product_model:form.product_model,
    state:selectedState?.name,district:selectedDistrict?.name,taluk:selectedTaluk?.name,state_code:stateCode,district_code:districtCode,taluk_code:talukCode,
    city:selectedTaluk?.name,target_count:Number(form.target_count),maximum_count:Number(form.maximum_count),deadline:form.deadline||null,
    requirements:form.requirements?{details:form.requirements}:{}});onCreated();
  }catch(e:any){const data=e?.response?.data;if(data?.existing_group_id){setExisting({id:data.existing_group_id,name:data.existing_group_name,members:data.existing_group_members,capacity:data.existing_group_capacity});setError(data.detail||'A matching group already exists.');}else setError(err(e));}finally{setBusy(false)}};
 return <form className="panel form-panel" onSubmit={submit}>
  <div className="eyebrow">START A BUYING GROUP</div><h2>Create your group</h2><p className="muted">Choose what you want to buy and where you want the group to operate. We will check for an existing group before creating a new one.</p>
  <div className="form-grid">
   <div className="wide form-section-label">01 <span>What do you want to buy?</span></div>
   <label>Product category<select required value={category} onChange={e=>{setCategory(e.target.value);setProductType('');setBrand('')}}><option value="">Select category</option>{PRODUCT_TAXONOMY.map(x=><option key={x.category}>{x.category}</option>)}</select></label>
   <label>Product type<select required disabled={!category} value={productType} onChange={e=>{setProductType(e.target.value);setBrand('')}}><option value="">Select product</option>{productTypes.map(x=><option key={x}>{x}</option>)}</select></label>
   <label>Brand<select required disabled={!productType} value={brand} onChange={e=>setBrand(e.target.value)}><option value="">Select brand</option>{brands.map(x=><option key={x}>{x}</option>)}</select></label>
   <label>Model / variant (optional)<input value={form.product_model} onChange={e=>setForm({...form,product_model:e.target.value})} placeholder="e.g. iPhone 17 Pro 256 GB"/></label>
   <label className="wide">Group name<input required value={form.name} onChange={e=>{setNameEdited(true);setForm({...form,name:e.target.value})}} placeholder="Group name"/></label>
   <div className="wide location-heading"><MapPin size={17}/><b>Group location</b><span className="muted">India Â· State â†’ District â†’ Taluk</span></div>
   <label>State / Union Territory<select required disabled={statesLoading||!states.length} value={stateCode} onChange={e=>setStateCode(e.target.value)}><option value="">{statesLoading?'Loading statesâ€¦':'Select state'}</option>{states.map(x=><option key={x.code} value={x.code}>{x.name}</option>)}</select></label>
   <label>District<select required disabled={!stateCode||districtsLoading||!districts.length} value={districtCode} onChange={e=>setDistrictCode(e.target.value)}><option value="">{districtsLoading?'Loading districtsâ€¦':'Select district'}</option>{districts.map(x=><option key={x.code} value={x.code}>{x.name}</option>)}</select></label>
   <label>Taluk / Tehsil / Mandal<select required disabled={!districtCode||taluksLoading||!taluks.length} value={talukCode} onChange={e=>setTalukCode(e.target.value)}><option value="">{taluksLoading?'Loading taluksâ€¦':'Select taluk'}</option>{taluks.map(x=><option key={x.code} value={x.code}>{x.name}</option>)}</select></label>
   {locationError&&<div className="error wide">{locationError} Check your internet connection and retry by changing the state or district selection.</div>}
   <label>Target buyers<input type="number" min="2" max={form.maximum_count} value={form.target_count} onChange={e=>setForm({...form,target_count:Number(e.target.value)})}/></label>
   <label>Maximum buyers<input type="number" min={form.target_count} max="500" value={form.maximum_count} onChange={e=>setForm({...form,maximum_count:Number(e.target.value)})}/></label>
   <label>Group deadline<input type="date" min={new Date().toISOString().slice(0,10)} value={form.deadline} onChange={e=>setForm({...form,deadline:e.target.value})}/></label>
   <label className="wide">Additional requirements<textarea value={form.requirements} onChange={e=>setForm({...form,requirements:e.target.value})} placeholder="Preferred specifications, quantity, colour or delivery requirements"/></label>
  </div>
  {error&&<div className="error"><AlertTriangle size={16}/> {error}</div>}
  {existing&&<div className="existing-group-notice"><b>Existing group found for the same product and location</b><p>{existing.name} Â· {existing.members}/{existing.capacity} members</p><Link className="btn btn-dark btn-small" to={`/groups/${existing.id}`}>View and join existing group <ChevronRight size={15}/></Link></div>}
  <div className="form-actions"><button className="btn btn-dark" disabled={busy||statesLoading||!category||!productType||!brand||!stateCode||!districtCode||!talukCode}>{busy?<><Loader2 className="spin" size={16}/> Checking and creatingâ€¦</>:'Check availability & create group'}</button></div>
  <p className="form-hint">If a matching group is still accepting buyers, we will suggest it. If it has reached its maximum capacity, you can create a new group.</p>
 </form>
}
function GroupCard({g,user,onJoined}:{g:Group;user:User|null;onJoined:()=>void}){const [error,setError]=useState('');const [busy,setBusy]=useState(false);const pct=Math.min(100,Math.round(g.interested_count/g.target_count*100));const join=async()=>{if(!user){location.href='/login';return}setBusy(true);setError('');try{await api.post(`/groups/${g.id}/join/`);onJoined()}catch(e){setError(err(e))}finally{setBusy(false)}};return <article className="group-card"><div className="group-card-top"><span className="tag">{g.location_taluk||g.city}{g.location_district?`, ${g.location_district}`:''}{g.location_state?`, ${g.location_state}`:''}</span><span className="status">â— {g.status}</span></div><div className="product-placeholder"><Tag size={35}/><span>{g.product_name}</span></div><h3>{g.name}</h3><div className="group-meta"><span><Users size={15}/>{g.interested_count} interested</span><span><ShieldCheck size={15}/>{g.verified_count} verified</span></div><div className="progress"><span style={{width:`${pct}%`}}/></div><div className="progress-foot"><span>{pct}% of target</span><span>Target {g.target_count}</span></div>{error&&<div className="error">{error}</div>}<div className="card-actions"><Link to={`/groups/${g.id}`} className="text-link">View group <ChevronRight size={15}/></Link><button className="btn btn-dark btn-small" disabled={g.joined||busy||user?.role==='SELLER'||user?.role==='ADMIN'} onClick={join}>{g.joined?'Joined':busy?'Joiningâ€¦':user?.role==='SELLER'?'Buyer only':'Join group'}</button></div></article>}
function GroupDetail({user}:{user:User|null}){const {id}=useParams();const [group,setGroup]=useState<Group|null>(null);const [offers,setOffers]=useState<Offer[]>([]);const [error,setError]=useState('');const [busy,setBusy]=useState(false);const load=async()=>{try{const r=await api.get(`/groups/${id}/`);setGroup(r.data);if(user){try{const o=await api.get(`/groups/${id}/offers/`);setOffers(o.data)}catch{setOffers([])}}}catch(e){setError(err(e))}};useEffect(()=>{load()},[id,user]);const join=async()=>{setBusy(true);try{await api.post(`/groups/${id}/join/`);await load()}catch(e){setError(err(e))}finally{setBusy(false)}};const respond=async(offerId:number,status:string)=>{try{await api.post(`/offers/${offerId}/respond/`,{status});setError('Your response has been recorded.')}catch(e){setError(err(e))}};if(!group)return <main className="page">{error||'Loading groupâ€¦'}</main>;const pct=Math.min(100,Math.round(group.interested_count/group.target_count*100));return <main className="page detail-page"><Link to="/explore" className="text-link">â† All groups</Link><div className="detail-hero"><div><div className="eyebrow">BUYING GROUP Â· {[group.location_taluk||group.city,group.location_district,group.location_state].filter(Boolean).join(', ')}</div><h1>{group.name}</h1><p>{group.product_name}. Buyers with a shared requirement coming together to request competitive seller quotations.</p><div className="detail-stats"><div><b>{group.interested_count}</b><span>Interested buyers</span></div><div><b>{group.verified_count}</b><span>Verified buyers</span></div><div><b>{group.target_count}</b><span>Target members</span></div></div></div><div className="detail-action"><span className="status">â— {group.status}</span><div className="progress"><span style={{width:`${pct}%`}}/></div><p className="muted">{pct}% towards group target</p><button className="btn btn-lime full" disabled={!user||group.joined||busy||user.role!=='BUYER'} onClick={join}>{!user?'Sign in to join':group.joined?'You have joined':user.role!=='BUYER'?'Buyer account required':busy?'Joiningâ€¦':'Join this group'}</button></div></div>{error&&<div className="error">{error}</div>}<section className="panel offers-panel"><h2>Available offers</h2>{offers.length?offers.map(o=><div className="offer-row" key={o.id}><div><b>{o.seller_name}</b><p>{o.group_name}</p></div><strong>{money(o.final_price)}</strong><div className="offer-actions"><button className="btn btn-dark btn-small" onClick={()=>respond(o.id,'ACCEPTED')}>Accept</button><button className="btn btn-light btn-small" onClick={()=>respond(o.id,'REJECTED')}>Reject</button></div></div>):<p className="muted">No offers have been published for this group yet.</p>}</section><div className="panel detail-note"><ShieldCheck/><div><b>No upfront payment. No guaranteed discount.</b><p>Joining records your interest. You purchase directly from the seller after reviewing the final offer.</p></div></div></main>}
function Dashboard({user}:{user:User|null}){const [data,setData]=useState<any>(null);const [groups,setGroups]=useState<Group[]>([]);const [purchases,setPurchases]=useState<any[]>([]);const [notifications,setNotifications]=useState<any[]>([]);const [error,setError]=useState('');const load=async()=>{if(!user)return;try{const [d,g,p,n]=await Promise.all([api.get('/dashboard/'),api.get('/groups/'),api.get('/purchases/').catch(()=>({data:[]})),api.get('/notifications/').catch(()=>({data:[]}))]);setData(d.data);setGroups((g.data.results||g.data).filter((x:Group)=>x.joined));setPurchases(p.data.results||p.data);setNotifications(n.data.results||n.data)}catch(e){setError(err(e))}};useEffect(()=>{load()},[user]);if(!user)return <main className="page"><div className="empty"><h2>Sign in to see your dashboard</h2><Link to="/login" className="btn btn-dark">Sign in</Link></div></main>;return <main className="page"><div className="page-heading"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>Good to see you, {user.username}.</h1><p>Here's what's happening across your COLLECTIVE.</p></div><span className="role-pill">{user.role} ACCOUNT</span></div>{error&&<div className="error">{error}</div>}<div className="metric-grid">{Object.entries(data?.metrics||{}).map(([k,v])=><div className="metric" key={k}><span>{k.replace(/_/g, ' ')}</span><b>{String(v)}</b><small>Live platform data</small></div>)}</div>{user.role==='BUYER'&&<section className="panel workspace-section"><div className="panel-head"><h2>My buying groups</h2><Link className="btn btn-dark btn-small" to="/explore">Explore groups</Link></div>{groups.length?groups.map(g=><p key={g.id}><Link to={`/groups/${g.id}`}>{g.name}</Link> Â· {g.status} Â· {g.interested_count}/{g.target_count} buyers</p>):<p className="muted">You haven't joined a group yet. Explore groups or create your own.</p>}</section>}<section className="panel workspace-section"><h2>Purchase tracking</h2>{purchases.length? purchases.map(p=><div className="offer-row" key={p.id}><div><b>{p.group}</b><p>{p.seller} Â· Buyer: {p.buyer}</p></div><span className="tag">{p.status}</span>{user.role==='ADMIN'&&<select defaultValue={p.status} onChange={async e=>{try{await api.post(`/purchases/${p.id}/update_status/`,{status:e.target.value});load()}catch(ex){setError(err(ex))}}}><option>LEAD</option><option>CONTACTED</option><option>CONFIRMED</option><option>COMPLETED</option><option>CANCELLED</option></select>}</div>):<p className="muted">No purchase records yet. Accepted buyer offers will appear here.</p>}</section><section className="panel workspace-section"><div className="panel-head"><h2>Notifications</h2><Bell size={19}/></div>{notifications.length?notifications.slice(0,8).map(n=><div className="offer-row" key={n.id}><div><b>{n.title}</b><p>{n.message}</p></div>{!n.read&&<button className="btn btn-light btn-small" onClick={async()=>{await api.post(`/notifications/${n.id}/mark_read/`);load()}}>Mark read</button>}</div>):<p className="muted">No notifications yet.</p>}</section><div className="dashboard-lower"><div className="panel"><div className="panel-head"><div><div className="eyebrow">NEXT STEP</div><h2>Keep your momentum.</h2></div><LayoutDashboard/></div><p className="muted">{user.role==='BUYER'?'Join a group and compare offers when sellers respond.':user.role==='SELLER'?'Review your invitations and submit competitive quotations.':'Review platform activity and seller quotations.'}</p><Link to={user.role==='SELLER'?'/seller':user.role==='ADMIN'?'/admin':'/explore'} className="btn btn-dark">Open workspace <ArrowUpRight size={16}/></Link></div><div className="panel dark-panel"><div className="eyebrow">THE COLLECTIVE PROMISE</div><h2>Clear offers.<br/>Your decision.</h2><p>We coordinate demand and seller conversations. You purchase directly from the seller.</p><ShieldCheck size={28}/></div></div></main>}


function SellerWorkspace({user}:{user:User|null}) {
  const [invitations,setInvitations]=useState<Invitation[]>([]);
  const [quotations,setQuotations]=useState<Quotation[]>([]);
  const [opportunities,setOpportunities]=useState<Group[]>([]);
  const [error,setError]=useState('');
  const [toast, setToast] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [selected,setSelected]=useState<Invitation|null>(null);
  const [busyId,setBusyId]=useState<number|null>(null);
  const [form,setForm]=useState({
    base_price:'',
    group_discount:'0',
    taxes:'0',
    insurance:'0',
    registration:'0',
    other_charges:'0',
    benefits:'',
    minimum_buyers:2,
    maximum_quantity:100,
    delivery_timeline:'',
    terms:''
  });
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);

  const load=async()=>{
    setLoading(true);
    setError('');
    try {
      const [i,q,o]=await Promise.all([
        api.get('/seller/invitations/'),
        api.get('/seller/quotations/'),
        api.get('/seller/opportunities/')
      ]);
      setInvitations(i.data.results||i.data);
      setQuotations(q.data.results||q.data);
      setOpportunities(o.data.results||o.data);
    } catch(e) {
      setError(err(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(()=>{
    if(user?.role==='SELLER') load();
  },[user]);
  useEffect(() => {
  if (!toast) return;

  const timer = window.setTimeout(() => {
    setToast(null);
  }, 5000);

  return () => window.clearTimeout(timer);
}, [toast]);
  if(user?.role!=='SELLER') {
    return <main className="page">
      <div className="empty">
        Sign in with a Seller account to access this workspace.
        <p><Link to="/login" className="btn btn-dark">Sign in</Link></p>
      </div>
    </main>;
  }

  const pending=invitations.filter(i=>i.status==='INVITED').length;
  const submitted=quotations.length;
  const approved=quotations.filter(q=>q.status==='APPROVED').length;

  const expressInterest=async(group:Group)=>{
    setBusyId(group.id);
    setError('');
    try {
      const response=await api.post(
        `/seller/opportunities/${group.id}/interest/`
      );
      await load();

      const invitationId=response.data.invitation_id;
      const invitation:Invitation={
        id:invitationId,
        group:group.id,
        group_name:group.name,
        status:'INVITED',
        seller_name:''
      };
      setSelected(invitation);
      setToast({
        title: 'Interest submitted successfully',
        message: 'The buying group members have been notified. You can now prepare and submit your quotation.'
      });
    } catch(e) {
      setError(err(e));
    } finally {
      setBusyId(null);
    }
  };

  const submit=async(e:React.FormEvent)=>{
    e.preventDefault();
    if(!selected) return;
    setBusy(true);
    setError('');
    try {
      await api.post('/seller/quotations/',{
        ...form,
        invitation:selected.id
      });
      setSelected(null);
      await load();
      setError('Quotation submitted successfully.');
    } catch(e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  };

  return <main className="page">
    <div className="page-heading">
      <div>
        <div className="eyebrow">COLLECTIVE SELLER PORTAL</div>
        <h1>Seller Workspace</h1>
        <p>Discover group opportunities and manage your quotations.</p>
      </div>
      <span className="role-pill">SELLER ACCOUNT</span>
    </div>

    {toast && (
      <div className="success-toast" role="status">
        <div className="success-toast-icon">
          <CheckCircle2 size={22} />
        </div>

        <div className="success-toast-content">
          <strong>{toast.title}</strong>
          <p>{toast.message}</p>
        </div>

        <button
          type="button"
          className="success-toast-close"
          onClick={() => setToast(null)}
          aria-label="Close notification"
        >
          <X size={18} />
        </button>
      </div>
    )}

    {error && <div className="error">{error}</div>}

    <div className="metric-grid">
      <div className="metric">
        <span>Total invitations</span>
        <b>{invitations.length}</b>
        <small>Groups shared with you</small>
      </div>
      <div className="metric">
        <span>Pending invitations</span>
        <b>{pending}</b>
        <small>Awaiting your response</small>
      </div>
      <div className="metric">
        <span>Quotations submitted</span>
        <b>{submitted}</b>
        <small>Your submitted quotations</small>
      </div>
      <div className="metric">
        <span>Approved quotations</span>
        <b>{approved}</b>
        <small>Approved by platform admin</small>
      </div>
    </div>

    <section className="panel workspace-section">
      <div className="panel-head">
        <div>
          <div className="eyebrow">SELLER MARKETPLACE</div>
          <h2>Discover buying opportunities</h2>
          <p className="muted">Find groups looking for products you can supply.</p>
        </div>
        <button className="btn btn-light btn-small" onClick={load}>
          Refresh
        </button>
      </div>

      {loading?<p className="muted">Loading opportunities...</p>:
        opportunities.length?
          <div className="group-grid">
            {opportunities.map(g=>{
              const alreadyInvited=invitations.some(i=>i.group===g.id);
              return <article className="group-card" key={g.id}>
                <div className="group-card-top">
                  <span className="tag">
                    {g.status}
                  </span>
                  <span className="status">
                    {g.interested_count} buyers
                  </span>
                </div>
                
                <div className="opportunity-image">
                  <img
                    src={getOpportunityImage(g.product_name, g.name, g.id)}
                    alt={g.product_name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.visibility = 'hidden';
                    }}
                  />
                  <span className="opportunity-image-label">
                    {g.product_name}
                  </span>
                </div>

                <h3>{g.name}</h3>
                <p className="muted">
                  {[g.location_taluk||g.city,g.location_district,g.location_state]
                    .filter(Boolean).join(', ')}
                </p>
                <div className="group-meta">
                  <span>
                    <Users size={15}/>
                    {g.interested_count}/{g.maximum_count} buyers
                  </span>
                  <span>
                    Target {g.target_count}
                  </span>
                </div>
                <div className="card-actions">
                  {alreadyInvited?
                    <button className="btn btn-light btn-small"
                      disabled>
                      Interest recorded
                    </button>
                    :
                    <button className="btn btn-dark btn-small"
                      disabled={busyId===g.id}
                      onClick={()=>expressInterest(g)}>
                      {busyId===g.id?'Processing...':'Express interest'}
                    </button>
                  }
                  <Link to={`/groups/${g.id}`} className="text-link">
                    View group <ChevronRight size={15}/>
                  </Link>
                </div>
              </article>;
            })}
          </div>
        :
          <div className="empty">
            <Store size={30}/>
            <h3>No opportunities available</h3>
            <p>New eligible buying groups will appear here.</p>
          </div>
      }
    </section>

    <section className="panel workspace-section">
      <div className="panel-head">
        <h2>Your invitations</h2>
      </div>
      {invitations.length?
        invitations.map(i=>
          <div className="offer-row" key={i.id}>
            <div>
              <b>{i.group_name}</b>
              <p>Invitation #{i.id}</p>
            </div>
            <span className="tag">{i.status}</span>
            {i.status==='INVITED'&&
              <div className="card-actions">
                <button className="btn btn-dark btn-small"
                  onClick={()=>setSelected(i)}>
                  Submit quotation
                </button>
                <button className="btn btn-light btn-small"
                  onClick={async()=>{
                    try {
                      await api.post(`/seller/invitations/${i.id}/decline/`);
                      await load();
                    } catch(e) {
                      setError(err(e));
                    }
                  }}>
                  Decline
                </button>
              </div>
            }
          </div>
        )
        :
        <p className="muted">No invitations yet.</p>
      }
    </section>

    <section className="panel workspace-section">
      <div className="panel-head">
        <h2>My quotations</h2>
      </div>
      {quotations.length?
        quotations.map(q=>
          <div className="offer-row" key={q.id}>
            <div>
              <b>{q.group_name}</b>
              <p>{q.seller_name}</p>
            </div>
            <strong>{money(q.final_price)}</strong>
            <span className="tag">{q.status}</span>
          </div>
        )
        :
        <p className="muted">You haven't submitted any quotations yet.</p>
      }
    </section>

    {selected&&
      <form className="panel form-panel" onSubmit={submit}>
        <h2>Quotation for {selected.group_name}</h2>
        <div className="form-grid">
          {(['base_price','group_discount','taxes','insurance','registration','other_charges'] as const).map(k=>
            <label key={k}>
              {k.replace(/_/g,' ')} (â‚¹)
              <input required={k==='base_price'} type="number" min="0"
                step="0.01" value={form[k]}
                onChange={e=>setForm({...form,[k]:e.target.value})}/>
            </label>
          )}
          <label>
            Minimum buyers
            <input type="number" min="1" value={form.minimum_buyers}
              onChange={e=>setForm({...form,minimum_buyers:Number(e.target.value)})}/>
          </label>
          <label>
            Maximum quantity
            <input type="number" min="1" value={form.maximum_quantity}
              onChange={e=>setForm({...form,maximum_quantity:Number(e.target.value)})}/>
          </label>
          <label>
            Delivery timeline
            <input value={form.delivery_timeline}
              onChange={e=>setForm({...form,delivery_timeline:e.target.value})}/>
          </label>
          <label className="wide">
            Benefits / terms
            <textarea value={form.terms}
              onChange={e=>setForm({...form,terms:e.target.value})}/>
          </label>
        </div>
        <button className="btn btn-dark" disabled={busy}>
          {busy?'Submitting...':'Submit quotation'}
        </button>
        <button type="button" className="btn btn-light"
          onClick={()=>setSelected(null)}>
          Cancel
        </button>
      </form>
    }
  </main>;
}


function AdminWorkspace({user}:{user:User|null}){const [sellers,setSellers]=useState<Seller[]>([]);const [groups,setGroups]=useState<Group[]>([]);const [quotes,setQuotes]=useState<Quotation[]>([]);const [groupId,setGroupId]=useState('');const [error,setError]=useState('');const load=async()=>{try{const [s,g,q]=await Promise.all([api.get('/admin/sellers/'),api.get('/groups/'),api.get('/seller/quotations/')]);setSellers(s.data.results||s.data);setGroups(g.data.results||g.data);setQuotes(q.data.results||q.data)}catch(e){setError(err(e))}};useEffect(()=>{if(user?.role==='ADMIN')load()},[user]);if(user?.role!=='ADMIN')return <main className="page"><div className="empty">Administrator account required.</div></main>;const invite=async()=>{try{const ids=sellers.filter(s=>s.verified).map(s=>s.id);await api.post(`/groups/${groupId}/invite_sellers/`,{seller_ids:ids});setError(`Invitations sent to ${ids.length} verified sellers.`);load()}catch(e){setError(err(e))}};const action=async(id:number,decision:string,publish=false)=>{try{await api.post(`/seller/quotations/${id}/${publish?'publish':'review'}/`,publish?{}:{decision});load()}catch(e){setError(err(e))}};return <main className="page"><div className="eyebrow">ADMIN WORKSPACE</div><h1>Platform operations</h1>{error&&<div className="error">{error}</div>}<section className="panel workspace-section"><h2>Seller verification</h2>{sellers.map(s=><div className="offer-row" key={s.id}><div><b>{s.business_name}</b><p>{s.username} Â· {s.city}</p></div><span>{s.verified?'Verified':'Pending'}</span>{!s.verified&&<button className="btn btn-dark btn-small" onClick={async()=>{await api.post(`/admin/sellers/${s.id}/verify/`,{verified:true});load()}}>Verify</button>}</div>)}</section><section className="panel workspace-section"><h2>Invite verified sellers to a group</h2><div className="form-grid"><label className="wide">Buying group<select value={groupId} onChange={e=>setGroupId(e.target.value)}><option value="">Select group</option>{groups.filter(g=>['FORMING','NEGOTIATION'].includes(g.status)).map(g=><option value={g.id} key={g.id}>{g.name}</option>)}</select></label></div><button className="btn btn-dark" disabled={!groupId||!sellers.some(s=>s.verified)} onClick={invite}>Invite all verified sellers</button></section><section className="panel workspace-section"><h2>Quotation review</h2>{quotes.map(q=><div className="offer-row" key={q.id}><div><b>{q.seller_name}</b><p>{q.group_name} Â· {q.status}</p></div><strong>{money(q.final_price)}</strong>{q.status==='SUBMITTED'&&<><button className="btn btn-dark btn-small" onClick={()=>action(q.id,'APPROVED')}>Approve</button><button className="btn btn-light btn-small" onClick={()=>action(q.id,'REJECTED')}>Reject</button></>}{q.status==='APPROVED'&&<button className="btn btn-dark btn-small" onClick={()=>action(q.id,'',true)}>Publish offer</button>}</div>)}{!quotes.length&&<p className="muted">No quotations submitted yet.</p>}</section></main>}
export default App;


