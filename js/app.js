const C=window.CONFIG,sb=C.SUPABASE_URL?supabase.createClient(C.SUPABASE_URL,C.SUPABASE_KEY):null;
const $=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString("fr-FR")+" FCFA";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const DEMO=[["Robe Téranga","Robes",35000],["Boubou Lumière","Robes",48000],["Ensemble Saly","Ensembles",42000],["Ensemble Casamance","Ensembles",39500],["Jupe Wax Dakar","Jupes",18000],["Foulard Soie Or","Accessoires",9500]].map((d,i)=>({id:"d"+i,name:d[0],category:d[1],price:d[2],stock:10}));
const SIZES=["S","M","L","XL"],COLORS=["#3b2a14","#5a1f2b","#1f3a2e","#1c2b45","#7a3b12","#2b2118"];
let P=[],cart=[],filter="Tout",sel={};
try{cart=JSON.parse(localStorage.getItem("msf_cart")||"[]").filter(i=>i.id!==undefined)}catch(e){}
const save=()=>{try{localStorage.setItem("msf_cart",JSON.stringify(cart))}catch(e){}};
const wa=t=>`https://wa.me/${C.WHATSAPP}${t?"?text="+encodeURIComponent(t):""}`;
$("wa").href=$("waf").href=wa("");

async function load(){
  if(sb){const{data,error}=await sb.from("products").select("*").eq("active",true).order("created_at",{ascending:false});
    if(!error){P=data;if(!P.length)$("grid").innerHTML="<p>La collection arrive bientôt.</p>"}else P=DEMO}
  else P=DEMO;
  $("demo").hidden=!!sb;filters();grid();update();
}
function filters(){
  const cats=["Tout",...new Set(P.map(p=>p.category))];
  $("filters").innerHTML=cats.map(c=>`<button aria-pressed="${c===filter}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
  $("filters").querySelectorAll("button").forEach(b=>b.onclick=()=>{filter=b.dataset.c;filters();grid()});
}
function pic(p,i){return p.image_url?`<img class="pic" src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">`:`<div class="pic" style="background:linear-gradient(145deg,${COLORS[i%6]},#c9a45a)">${esc(p.name[0])}</div>`}
function grid(){
  $("grid").innerHTML=P.filter(p=>filter==="Tout"||p.category===filter).map((p,i)=>{const s=sel[p.id]||"M",out=p.stock<=0;
    return `<article class="card"><div data-o="${p.id}" style="cursor:pointer">${pic(p,i)}</div><div class="in"><h3>${esc(p.name)}</h3><span class="price">${fmt(p.price)}</span><button class="lnk" data-o="${p.id}">Voir le détail</button>${p.description?`<p>${esc(p.description)}</p>`:""}
    <div class="sizes">${SIZES.map(z=>`<button aria-pressed="${z===s}" data-p="${p.id}" data-z="${z}">${z}</button>`).join("")}</div>
    ${out?'<span class="out">Épuisé</span>':`<button class="btn dark" data-add="${p.id}">Ajouter au panier</button>`}</div></article>`}).join("");
  $("grid").querySelectorAll("[data-z]").forEach(b=>b.onclick=()=>{sel[b.dataset.p]=b.dataset.z;grid()});
  $("grid").querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>add(b.dataset.add));
  $("grid").querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>detail(b.dataset.o));
}
function payInfo(m,t,ref){const n=m==="Wave"?C.PAY_WAVE:C.PAY_OM;return n?`Envoyez <b>${fmt(t)}</b> par ${m} au <b>${esc(n)}</b> en indiquant <b>${ref}</b>, puis envoyez la capture sur WhatsApp pour confirmer.`:`Paiement ${m} : la boutique vous contactera pour confirmer.`}
function detail(id){
  const p=P.find(x=>String(x.id)===id),im=p.images&&p.images.length?p.images:(p.image_url?[p.image_url]:[]),z=sel[id]||"M";
  $("dlg").innerHTML=`<button class="close" id="dx" aria-label="Fermer">×</button><div class="dg"><div>${im.length?`<img id="big" class="pic" src="${esc(im[0])}" alt="${esc(p.name)}">`+(im.length>1?`<div class="th">${im.map((u,i)=>`<img src="${esc(u)}" alt="Photo ${i+1}" data-t="${i}">`).join("")}</div>`:""):pic(p,0)}</div>
  <div><h2>${esc(p.name)}</h2><p class="price">${fmt(p.price)}</p><p>${esc(p.description||"")}</p><div class="sizes">${SIZES.map(s=>`<button data-s="${s}" aria-pressed="${s===z}">${s}</button>`).join("")}</div>${p.stock<=0?'<span class="out">Épuisé</span>':'<button class="btn dark" id="da">Ajouter au panier</button>'}</div></div>`;
  $("dlg").querySelectorAll("[data-t]").forEach(t=>t.onclick=()=>$("big").src=im[+t.dataset.t]);
  $("dlg").querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{sel[id]=b.dataset.s;$("dlg").querySelectorAll("[data-s]").forEach(x=>x.setAttribute("aria-pressed",x===b));grid()});
  $("dx").onclick=()=>$("dlg").close();$("dlg").onclick=e=>{if(e.target===$("dlg"))$("dlg").close()};
  if($("da"))$("da").onclick=()=>{$("dlg").close();add(id)};
  $("dlg").showModal();
}
function add(id){const p=P.find(x=>String(x.id)===id),z=sel[id]||"M",k=id+z,it=cart.find(i=>i.k===k);
  it?it.q++:cart.push({k,id:p.id,name:p.name,price:p.price,z,q:1});update();openCart()}
const total=()=>cart.reduce((s,i)=>s+i.price*i.q,0);
function update(){$("count").textContent=cart.reduce((s,i)=>s+i.q,0);save();renderCart()}
function renderCart(){
  if(!cart.length){$("cartBody").innerHTML=`<h2>Votre panier</h2><p>Il est vide. Choisissez une pièce pour commencer.</p>`;return}
  $("cartBody").innerHTML=`<h2>Votre panier</h2>`+cart.map(i=>`<div class="row"><div>${esc(i.name)}<br><small>Taille ${i.z} · ${fmt(i.price)}</small></div><div class="qty"><button data-m="${i.k}" aria-label="Retirer un">−</button> ${i.q} <button data-pl="${i.k}" aria-label="Ajouter un">+</button></div></div>`).join("")+
  `<div class="total"><span>Total</span><span>${fmt(total())}</span></div>
  <input id="nm" placeholder="Nom complet" autocomplete="name"><input id="tel" type="tel" placeholder="Téléphone (ex. 77 123 45 67)" autocomplete="tel"><input id="adr" placeholder="Ville et adresse de livraison" autocomplete="street-address">
  <div class="pay"><label><input type="radio" name="pay" value="Wave" checked>Wave</label><label><input type="radio" name="pay" value="Orange Money">Orange Money</label><label><input type="radio" name="pay" value="Paiement à la livraison">Paiement à la livraison</label></div>
  <div class="err" id="err" role="alert"></div><button class="btn" id="order" style="width:100%">Commander ${fmt(total())}</button>`;
  $("cartBody").querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>chg(b.dataset.m,-1));
  $("cartBody").querySelectorAll("[data-pl]").forEach(b=>b.onclick=()=>chg(b.dataset.pl,1));
  $("order").onclick=order;
}
function chg(k,d){const i=cart.find(x=>x.k===k);i.q+=d;if(i.q<=0)cart=cart.filter(x=>x.k!==k);update()}
async function order(){
  const n=$("nm").value.trim(),t=$("tel").value.trim(),a=$("adr").value.trim();
  if(!n||t.replace(/\D/g,"").length<9||!a){$("err").textContent="Indiquez votre nom, un téléphone à 9 chiffres et votre adresse.";return}
  const m=document.querySelector("input[name=pay]:checked").value;let items=cart.map(i=>({nom:i.name,taille:i.z,qte:i.q,prix:i.price})),ref="MSF-"+Date.now().toString(36).toUpperCase(),tot=total();
  $("order").disabled=true;
  if(sb){const{data,error}=await sb.functions.invoke("create-order",{body:{name:n,phone:t,address:a,payment_method:m,items:cart.map(i=>({id:i.id,size:i.z,qty:i.q}))}});
    if(error||!data||!data.ref){let msg="La commande n’a pas pu être envoyée. Réessayez ou écrivez-nous sur WhatsApp.";try{const j=await error.context.json();if(j.error)msg=j.error}catch(e){}$("err").textContent=msg;$("order").disabled=false;return}
    ref=data.ref;tot=data.total;items=data.items}
  const txt=`Bonjour, commande ${ref}\n${items.map(i=>`${i.qte}x ${i.nom} (${i.taille})`).join("\n")}\nTotal : ${fmt(tot)}\nPaiement : ${m}\nNom : ${n}\nAdresse : ${a}`;
  cart=[];update();
  $("cartBody").innerHTML=`<div class="ok"><h2>Merci ${esc(n.split(" ")[0])} !</h2><p>Commande ${ref} enregistrée.</p>
  <p>${m==="Paiement à la livraison"?`Vous paierez ${fmt(tot)} à la réception.`:payInfo(m,tot,ref)}</p>
  <a class="btn" target="_blank" rel="noopener" href="${wa(txt)}">Envoyer ma commande sur WhatsApp</a></div>`;
}
const openCart=()=>{$("cart").classList.add("open");$("ov").classList.add("open");renderCart()};
const closeCart=()=>{$("cart").classList.remove("open");$("ov").classList.remove("open")};
$("openCart").onclick=openCart;$("closeCart").onclick=closeCart;$("ov").onclick=closeCart;
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeCart()});
load();
