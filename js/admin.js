const C=window.CONFIG,$=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString("fr-FR")+" FCFA";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
if(!C.SUPABASE_URL){document.querySelector(".wrap").innerHTML="<p>Renseignez js/config.js (voir LISEZMOI.md).</p>"}
else{
const sb=supabase.createClient(C.SUPABASE_URL,C.SUPABASE_KEY);let prods=[];
const show=ok=>{$("login").hidden=ok;$("panel").hidden=!ok;$("out").hidden=!ok;if(ok){loadP();loadO()}};
sb.auth.getSession().then(({data})=>show(!!data.session));
$("go").onclick=async()=>{const{error}=await sb.auth.signInWithPassword({email:$("em").value.trim(),password:$("pw").value});
  error?$("lerr").textContent="Email ou mot de passe incorrect.":show(true)};
$("out").onclick=async()=>{await sb.auth.signOut();show(false)};
const tab=n=>{$("v1").hidden=n!==1;$("v2").hidden=n!==2;$("t1").setAttribute("aria-pressed",n===1);$("t2").setAttribute("aria-pressed",n===2)};
$("t1").onclick=()=>tab(1);$("t2").onclick=()=>tab(2);

let ords=[];
function dash(o){if(o)ords=o;const now=new Date(),ok=ords.filter(x=>x.status!=="Annulée"),day=ok.filter(x=>new Date(x.created_at).toDateString()===now.toDateString()),mo=ok.filter(x=>{const d=new Date(x.created_at);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear()}),s=a=>a.reduce((z,x)=>z+x.total,0),todo=ords.filter(x=>x.status==="Nouvelle"||x.status==="Payée").length,low=prods.filter(p=>p.active&&p.stock<=2).length;
$("dash").innerHTML=[["Commandes du jour",fmt(s(day)),day.length+" commande(s)"],["Commandes du mois",fmt(s(mo)),mo.length+" commande(s)"],["À traiter",todo,"nouvelles ou payées"],["Stock faible",low,"2 pièces ou moins"]].map(c=>`<div class="box" style="margin:0"><small>${c[0]}</small><h3>${c[1]}</h3><small>${c[2]}</small></div>`).join("")}
let imgs=[];
function pv(){$("pv").innerHTML=imgs.map((u,i)=>`<div style="position:relative"><img src="${esc(u)}" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:6px"><button type="button" data-x="${i}" class="btn sm dark" style="position:absolute;top:4px;right:4px" aria-label="Retirer la photo">×</button></div>`).join("");$("pv").querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>{imgs.splice(+b.dataset.x,1);pv()})}
function shrink(f){return new Promise((ok,ko)=>{const im=new Image();im.onload=()=>{const s=Math.min(1,1200/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=im.width*s;c.height=im.height*s;c.getContext("2d").drawImage(im,0,0,c.width,c.height);c.toBlob(b=>b?ok(b):ko(new Error("image illisible")),"image/jpeg",.82)};im.onerror=()=>ko(new Error("image illisible"));im.src=URL.createObjectURL(f)})}
$("pf").onchange=async e=>{$("pm").textContent="Envoi des photos…";for(const f of e.target.files){try{const b=await shrink(f),n=Date.now()+"-"+Math.random().toString(36).slice(2,7)+".jpg",{error}=await sb.storage.from("products").upload(n,b,{contentType:"image/jpeg"});if(error)throw error;imgs.push(sb.storage.from("products").getPublicUrl(n).data.publicUrl)}catch(x){$("pm").textContent="Erreur photo : "+(x.message||"envoi impossible");return}}e.target.value="";pv();$("pm").textContent="Photos ajoutées. Cliquez sur Enregistrer."};
async function loadP(){const{data}=await sb.from("products").select("*").order("created_at",{ascending:false});prods=data||[];
  $("ptbl").innerHTML="<tr><th>Produit</th><th>Prix</th><th>Stock</th><th>Visible</th><th></th></tr>"+prods.map(p=>`<tr><td>${esc(p.name)}<br><small>${esc(p.category)}</small></td><td>${fmt(p.price)}</td><td>${p.stock}</td><td><input type="checkbox" style="width:auto" ${p.active?"checked":""} data-v="${p.id}"></td><td><button class="btn sm" data-e="${p.id}">Modifier</button> <button class="btn sm dark" data-d="${p.id}">Supprimer</button></td></tr>`).join("");
  $("ptbl").querySelectorAll("[data-e]").forEach(b=>b.onclick=()=>edit(+b.dataset.e));
  $("ptbl").querySelectorAll("[data-d]").forEach(b=>b.onclick=async()=>{if(confirm("Supprimer ce produit ?")){await sb.from("products").delete().eq("id",b.dataset.d);loadP()}});
  $("ptbl").querySelectorAll("[data-v]").forEach(b=>b.onchange=async()=>{await sb.from("products").update({active:b.checked}).eq("id",b.dataset.v)});dash()}
function edit(id){const p=prods.find(x=>x.id===id);$("pid").value=p.id;$("pn").value=p.name;$("pc").value=p.category||"";$("pp").value=p.price;$("ps").value=p.stock;$("pi").value="";imgs=p.images&&p.images.length?[...p.images]:(p.image_url?[p.image_url]:[]);pv();$("pd").value=p.description||"";scrollTo(0,0)}
const clear=()=>{["pid","pn","pc","pp","ps","pi","pd"].forEach(i=>$(i).value="");imgs=[];pv()};$("reset").onclick=clear;
$("save").onclick=async()=>{const lk=$("pi").value.trim();if(lk&&!imgs.includes(lk))imgs.push(lk);const r={images:imgs,name:$("pn").value.trim(),category:$("pc").value.trim()||"Divers",price:parseInt($("pp").value),stock:parseInt($("ps").value)||0,image_url:imgs[0]||null,description:$("pd").value.trim()||null};
  if(!r.name||isNaN(r.price)){$("pm").textContent="Le nom et le prix sont obligatoires.";return}
  const{error}=$("pid").value?await sb.from("products").update(r).eq("id",$("pid").value):await sb.from("products").insert(r);
  $("pm").textContent=error?"Erreur : "+error.message:"Produit enregistré.";if(!error){clear();loadP()}};

function parseCSV(t){const first=t.split(/\r?\n/)[0],d=first.split(";").length>first.split(",").length?";":",",rows=[];let row=[],f="",q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'&&t[i+1]==='"'){f+='"';i++}else if(c==='"')q=false;else f+=c}
    else if(c==='"')q=true;else if(c===d){row.push(f);f=""}
    else if(c==="\n"||c==="\r"){if(c==="\r"&&t[i+1]==="\n")i++;row.push(f);f="";if(row.some(x=>x.trim()))rows.push(row);row=[]}else f+=c}
  row.push(f);if(row.some(x=>x.trim()))rows.push(row);return rows}
$("csv").onchange=async e=>{const f=e.target.files[0];if(!f)return;const rows=parseCSV((await f.text()).replace(/^\uFEFF/,"")),h=rows.shift().map(x=>x.trim().toLowerCase());
  const col=n=>h.indexOf(n),out=[];let bad=0;
  rows.forEach(r=>{const price=parseInt(String(r[col("prix")]||"").replace(/\D/g,"")),name=(r[col("nom")]||"").trim();
    if(!name||isNaN(price)){bad++;return}
    out.push({name,category:(r[col("categorie")]||"Divers").trim(),price,stock:parseInt(r[col("stock")])||0,image_url:(r[col("image")]||"").trim()||null,description:(r[col("description")]||"").trim()||null})});
  if(!out.length){$("cm").textContent="Aucune ligne valide. Vérifiez les colonnes du modèle.";return}
  const{error}=await sb.from("products").insert(out);
  $("cm").textContent=error?"Erreur : "+error.message:`${out.length} produit(s) importé(s)${bad?`, ${bad} ligne(s) ignorée(s)`:""}.`;e.target.value="";loadP()};
$("tpl").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\uFEFFnom;categorie;prix;stock;image;description\nRobe Exemple;Robes;35000;5;https://exemple.com/photo.jpg;Robe en wax\n"],{type:"text/csv"}));a.download="modele-produits.csv";a.click()};

async function loadO(){const{data}=await sb.from("orders").select("*").order("created_at",{ascending:false});
  $("otbl").innerHTML="<tr><th>Commande</th><th>Client</th><th>Articles</th><th>Statut</th></tr>"+(data||[]).map(o=>`<tr><td>${esc(o.ref)}<br><small>${new Date(o.created_at).toLocaleString("fr-FR")}</small></td><td>${esc(o.customer_name)}<br>${esc(o.phone)}<br><small>${esc(o.address)}</small></td><td>${o.items.map(i=>`${i.qte}x ${esc(i.nom)} (${esc(i.taille)})`).join("<br>")}<br><b>${fmt(o.total)}</b> · ${esc(o.payment_method)}<br><small>Paiement : ${esc(o.payment_status||"En attente")}</small></td><td><select data-o="${o.id}">${["Nouvelle","Payée","Expédiée","Livrée","Annulée"].map(s=>`<option ${s===o.status?"selected":""}>${s}</option>`).join("")}</select><br><button class="btn sm dark" data-del="${o.id}" style="margin-top:.4rem">Supprimer</button></td></tr>`).join("");
  $("otbl").querySelectorAll("[data-o]").forEach(s=>s.onchange=async()=>{await sb.from("orders").update({status:s.value}).eq("id",s.dataset.o);loadO()});
  $("otbl").querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{if(confirm("Supprimer définitivement cette commande ?")){await sb.from("orders").delete().eq("id",b.dataset.del);loadO()}});dash(data||[])}
}
