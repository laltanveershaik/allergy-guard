const cfg = window.APP_CONFIG || {};
const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR-PROJECT") &&
  cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_");
const db = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
let user = null, signup = false, file = null, allergens = [], scans = [];
const $ = id => document.getElementById(id);
const common = ["Milk","Eggs","Peanuts","Tree nuts","Soy","Wheat","Fish","Crustaceans","Sesame","Mustard","Celery","Lupin","Molluscs","Sulphites"];

function notify(message) {
  const t=$("toast"); t.textContent=message; t.classList.add("show");
  setTimeout(()=>t.classList.remove("show"),3000);
}
function authMessage(message, error=false) {
  $("authMessage").textContent=message;
  $("authMessage").style.color=error?"#ff9aa7":"#aaa5c4";
}
$("loginTab").onclick=()=>setAuthMode(false);
$("signupTab").onclick=()=>setAuthMode(true);
function setAuthMode(value) {
  signup=value; $("loginTab").classList.toggle("active",!value);
  $("signupTab").classList.toggle("active",value);
  $("authSubmit").innerHTML=value?'Create account <span>→</span>':'Sign in <span>→</span>';
  authMessage(value?"Create an account to save your private allergy profile.":"Sign in to access your saved scans.");
}
$("authForm").addEventListener("submit", async e=>{
  e.preventDefault();
  if(!db){authMessage("First add your Supabase URL and anon key in config.js.",true);return;}
  const button=$("authSubmit"); button.disabled=true;
  try {
    const email=$("email").value.trim(), password=$("password").value;
    const result=signup ? await db.auth.signUp({email,password}) : await db.auth.signInWithPassword({email,password});
    if(result.error) throw result.error;
    if(signup && !result.data.session) authMessage("Account created. Check your email to confirm, then sign in.");
    else if(result.data.user){user=result.data.user;await enterApp();}
  } catch(err){authMessage(err.message||"Authentication failed.",true);}
  finally{button.disabled=false;}
});
async function enterApp(){
  $("authScreen").classList.add("hidden"); $("app").classList.remove("hidden");
  $("userEmail").textContent=user.email; $("avatar").textContent=$("topAvatar").textContent=(user.email||"A")[0].toUpperCase();
  await loadProfile(); await loadScans(); showPage("dashboard");
}
async function initSession(){
  if(!db)return;
  const {data}=await db.auth.getSession();
  if(data.session){user=data.session.user;await enterApp();}
}
$("logoutBtn").onclick=async()=>{if(db)await db.auth.signOut();user=null;$("app").classList.add("hidden");$("authScreen").classList.remove("hidden");};
function showPage(page){
  document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));
  $(page+"Page").classList.add("active");
  document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x.dataset.page===page));
  $("pageTitle").textContent=({dashboard:"Overview",scanner:"Food scanner",history:"Scan history",profile:"Allergy profile"})[page];
}
document.querySelectorAll(".nav-item").forEach(x=>x.onclick=()=>showPage(x.dataset.page));
document.querySelectorAll("[data-go]").forEach(x=>x.onclick=()=>showPage(x.dataset.go));

async function loadProfile(){
  const {data,error}=await db.from("profiles").select("allergens").eq("id",user.id).maybeSingle();
  if(error){notify("Could not load profile: "+error.message);return;}
  allergens=data?.allergens||[]; renderAllergenOptions(); renderChips();
}
function renderAllergenOptions(){
  const wrap=$("allergenOptions");wrap.innerHTML="";
  common.forEach(name=>{
    const label=document.createElement("label");label.className="allergen-option";
    const input=document.createElement("input");input.type="checkbox";input.value=name;
    input.checked=allergens.some(x=>x.toLowerCase()===name.toLowerCase());
    label.append(input,document.createTextNode(name));wrap.append(label);
  });
}
function renderChips(){
  const wrap=$("scannerAllergies");wrap.innerHTML="";
  if(!allergens.length){wrap.textContent="No allergens selected yet.";return;}
  allergens.forEach(name=>{const el=document.createElement("span");el.className="chip";el.textContent=name;wrap.append(el);});
}
$("saveProfile").onclick=async()=>{
  const selected=[...document.querySelectorAll("#allergenOptions input:checked")].map(x=>x.value);
  const custom=$("customAllergen").value.trim();
  if(custom&&!selected.some(x=>x.toLowerCase()===custom.toLowerCase()))selected.push(custom);
  const {error}=await db.from("profiles").upsert({id:user.id,email:user.email,allergens:selected,updated_at:new Date().toISOString()});
  if(error){$("profileMessage").textContent=error.message;return;}
  allergens=selected;$("customAllergen").value="";renderAllergenOptions();renderChips();
  $("profileMessage").textContent="Your allergy profile has been saved.";notify("Profile saved.");
};
async function loadScans(){
  const {data,error}=await db.from("scans").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(100);
  if(error){notify("Could not load scan history: "+error.message);return;}
  scans=data||[];renderStats();renderRecent();renderHistory();
}
function renderStats(){
  $("totalScans").textContent=scans.length;
  $("clearScans").textContent=scans.filter(x=>x.status==="CLEAR").length;
  $("matchScans").textContent=scans.filter(x=>x.status==="MATCH").length;
}
function makeHistoryRow(scan){
  const row=document.createElement("div");row.className="history-row";
  const info=document.createElement("div"),name=document.createElement("b"),date=document.createElement("small");
  name.textContent=scan.product_name||"Food label scan";
  date.textContent=new Date(scan.created_at).toLocaleString();
  info.append(name,date);
  const status=document.createElement("span");status.className="history-status "+(scan.status==="MATCH"?"match":scan.status==="CLEAR"?"clear":"");
  status.textContent=scan.status==="MATCH"?"Potential match":scan.status==="CLEAR"?"No text match":"Needs review";
  const count=document.createElement("small");count.textContent=(scan.matches||[]).length+" match(es)";
  row.append(info,status,count);return row;
}
function renderRecent(){
  const wrap=$("recentList");wrap.innerHTML="";
  if(!scans.length){wrap.innerHTML='<div class="empty-state"><span>◷</span><b>No scans yet</b><p>Your food label checks will appear here.</p></div>';return;}
  scans.slice(0,5).forEach(x=>wrap.append(makeHistoryRow(x)));
}
function renderHistory(){
  const wrap=$("historyList");wrap.innerHTML="";
  if(!scans.length){wrap.innerHTML='<div class="empty-state"><span>◷</span><b>No history yet</b><p>Your completed scans will appear here.</p></div>';return;}
  scans.forEach(x=>wrap.append(makeHistoryRow(x)));
}
function renderStatsAndLists(){renderStats();renderRecent();renderHistory();}
const drop=$("dropzone"),input=$("imageInput");
function chooseFile(f){
  if(!f)return;
  if(!["image/jpeg","image/png","image/webp"].includes(f.type)){notify("Use a JPG, PNG or WEBP image.");return;}
  if(f.size>8*1024*1024){notify("Image must be smaller than 8 MB.");return;}
  file=f;$("previewImage").src=URL.createObjectURL(f);$("fileName").textContent=f.name;
  $("previewWrap").classList.remove("hidden");drop.classList.add("hidden");
  $("scanBtn").disabled=false;$("resultPanel").classList.add("hidden");
}
input.onchange=()=>chooseFile(input.files[0]);
$("removeImage").onclick=()=>{file=null;input.value="";$("previewWrap").classList.add("hidden");drop.classList.remove("hidden");$("scanBtn").disabled=true;};
["dragenter","dragover"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.style.borderColor="#c4aaff";}));
["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.style.borderColor="";}));
drop.addEventListener("drop",e=>chooseFile(e.dataTransfer.files[0]));
$("scanBtn").onclick=async()=>{
  if(!file)return;
  if(!allergens.length){notify("Add at least one allergen in your profile first.");showPage("profile");return;}
  const button=$("scanBtn");button.disabled=true;button.textContent="Reading label…";
  try{
    const form=new FormData();form.append("image",file);form.append("allergens",JSON.stringify(allergens));
    const response=await fetch((cfg.API_BASE_URL||"http://127.0.0.1:5000")+"/api/scan",{method:"POST",body:form});
    const result=await response.json();if(!response.ok)throw new Error(result.error||"Scanner request failed.");
    const record={user_id:user.id,product_name:file.name,allergens_checked:allergens,matches:result.matches||[],status:result.status,extracted_text:result.extracted_text||"",ocr_confidence:result.ocr_confidence??null};
    const {data,error}=await db.from("scans").insert(record).select().single();
    if(error)throw new Error("Analysis finished but saving failed: "+error.message);
    scans.unshift(data);renderStatsAndLists();displayResult(result);notify("Label analysis complete.");
  }catch(err){notify(err.message||"Could not analyze image.");}
  finally{button.disabled=false;button.innerHTML='Analyze ingredients <span>✦</span>';}
};
function displayResult(r){
  $("resultPanel").classList.remove("hidden");
  const match=r.status==="MATCH",uncertain=r.status==="UNCERTAIN";
  $("resultTitle").textContent=match?"Potential allergen match":uncertain?"Could not assess confidently":"No selected allergen text match";
  $("resultBadge").textContent=match?"MATCH FOUND":uncertain?"REVIEW IMAGE":"NO MATCH FOUND";
  $("resultBadge").className="result-badge "+(match?"match":uncertain?"":"clear");
  $("resultSummary").textContent=match?"The extracted label contains one or more terms matching your selected allergy profile. Do not consume until you have checked the complete package and obtained appropriate advice.":uncertain?"The extracted text was too short or unclear. Upload a sharper image and check the package manually.":"No selected allergen terms were found in the extracted text. This does not establish that the food is safe.";
  const list=$("matchesList");list.innerHTML="";
  (r.matches||[]).forEach(m=>{const row=document.createElement("div");row.className="match-row";const a=document.createElement("b"),b=document.createElement("small");a.textContent=m.allergen;b.textContent="Matched text: "+m.matched_text;row.append(a,b);list.append(row);});
  if(!r.matches?.length)list.innerHTML='<div class="match-row">No direct text matches detected.</div>';
  $("extractedText").textContent=r.extracted_text||"No text extracted.";
}
initSession();
async function uploadFoodImage(file) {
    try {
        const { data: { user }, error: userError } =
            await supabase.auth.getUser();

        if (userError || !user) {
            alert("Please login first.");
            return null;
        }

        if (!file) {
            alert("Please select a food image.");
            return null;
        }

        const filePath = `${user.id}/${Date.now()}-${file.name}`;

        const { data, error } = await supabase.storage
            .from("food-images")
            .upload(filePath, file);

        if (error) {
            throw error;
        }

        alert("Food image uploaded successfully!");

        return data.path;

    } catch (error) {
        console.error("Upload error:", error.message);
        alert("Upload failed: " + error.message);
        return null;
    }
}
document.addEventListener("DOMContentLoaded", () => {
    const imageInput = document.getElementById("foodImage");

    if (imageInput) {
        imageInput.addEventListener("change", async (event) => {
            const file = event.target.files[0];

            if (file) {
                const uploadedPath = await uploadFoodImage(file);

               if (uploadedPath) {
    console.log("Uploaded file path:", uploadedPath);
    await scanFoodImage(file);
}
            }
        });
    }
});
async function scanFoodImage(file) {
    try {
        if (!file) {
            alert("Please select a food image.");
            return;
        }

        const formData = new FormData();
        formData.append("image", file);

        const response = await fetch("http://127.0.0.1:5000/api/scan", {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Scanning failed");
        }

        console.log("Scan Result:", result);

        alert(
            "SCAN COMPLETED\n\n" +
            JSON.stringify(result, null, 2)
        );

    } catch (error) {
        console.error("Scanner Error:", error);
        alert("Scanner error: " + error.message);
    }
}