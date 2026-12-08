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

async function loadP(){const{data}=await sb.from("products").select("*").order("created_at",{ascending:false});prods=data||[];
  $("ptbl").innerHTML="<tr><th>Produit</th><th>Prix</th><th>Stock</th><th>Visible</th><th></th></tr>"+prods.map(p=>`<tr><td>${esc(p.name)}<br><small>${esc(p.category)}</small></td><td>${fmt(p.price)}</td><td>${p.stock}</td><td><input type="checkbox" style="width:auto" ${p.active?"checked":""} data-v="${p.id}"></td><td><button class="btn sm" data-e="${p.id}">Modifier</button> <button class="btn sm dark" data-d="${p.id}">Supprimer</button></td></tr>`).join("");
  $("ptbl").querySelectorAll("[data-e]").forEach(b=>b.onclick=()=>edit(+b.dataset.e));
  $("ptbl").querySelectorAll("[data-d]").forEach(b=>b.onclick=async()=>{if(confirm("Supprimer ce produit ?")){await sb.from("products").delete().eq("id",b.dataset.d);loadP()}});
  $("ptbl").querySelectorAll("[data-v]").forEach(b=>b.onchange=async()=>{await sb.from("products").update({active:b.checked}).eq("id",b.dataset.v)})}
function edit(id){const p=prods.find(x=>x.id===id);$("pid").value=p.id;$("pn").value=p.name;$("pc").value=p.category||"";$("pp").value=p.price;$("ps").value=p.stock;$("pi").value=p.image_url||"";$("pd").value=p.description||"";scrollTo(0,0)}
const clear=()=>["pid","pn","pc","pp","ps","pi","pd"].forEach(i=>$(i).value="");$("reset").onclick=clear;
$("save").onclick=async()=>{const r={name:$("pn").value.trim(),category:$("pc").value.trim()||"Divers",price:parseInt($("pp").value),stock:parseInt($("ps").value)||0,image_url:$("pi").value.trim()||null,description:$("pd").value.trim()||null};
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
  $("otbl").innerHTML="<tr><th>Commande</th><th>Client</th><th>Articles</th><th>Statut</th></tr>"+(data||[]).map(o=>`<tr><td>${esc(o.ref)}<br><small>${new Date(o.created_at).toLocaleString("fr-FR")}</small></td><td>${esc(o.customer_name)}<br>${esc(o.phone)}<br><small>${esc(o.address)}</small></td><td>${o.items.map(i=>`${i.qte}x ${esc(i.nom)} (${esc(i.taille)})`).join("<br>")}<br><b>${fmt(o.total)}</b> · ${esc(o.payment_method)}</td><td><select data-o="${o.id}">${["Nouvelle","Payée","Expédiée","Livrée","Annulée"].map(s=>`<option ${s===o.status?"selected":""}>${s}</option>`).join("")}</select></td></tr>`).join("");
  $("otbl").querySelectorAll("[data-o]").forEach(s=>s.onchange=()=>sb.from("orders").update({status:s.value}).eq("id",s.dataset.o))}
}
