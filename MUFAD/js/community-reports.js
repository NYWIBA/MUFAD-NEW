
(() => {
 "use strict";
 const db=window.supabaseClient,$=id=>document.getElementById(id);
 const state={user:null,isAdmin:false,units:[],unitId:null};

 function message(text,type=""){
  const el=$("message");
  el.textContent=text;
  el.className=type;
 }

 function activate(tab){
  $("activityForm").classList.toggle("hidden",tab!=="activity");
  $("financialForm").classList.toggle("hidden",tab!=="financial");
  document.querySelectorAll("[data-tab]").forEach(b=>
   b.classList.toggle("active",b.dataset.tab===tab)
  );
 }

 async function loadUnits(){
  const {data:members,error:memberError}=await db
   .from("community_unit_memberships")
   .select("unit_id,community_units(id,unit_name,registration_status)")
   .eq("user_id",state.user.id)
   .eq("membership_status","approved");

  if(memberError)throw memberError;

  const {data:coordinators,error:coordError}=await db
   .from("community_unit_coordinators")
   .select("unit_id,community_units(id,unit_name,registration_status)")
   .eq("user_id",state.user.id);

  if(coordError)throw coordError;

  let candidates=[];

  if(state.isAdmin){
   const {data,error}=await db
    .from("community_units")
    .select("id,unit_name,registration_status")
    .eq("registration_status","approved")
    .order("unit_name");

   if(error)throw error;
   candidates=data||[];
  }else{
   candidates=[
    ...(members||[]).map(x=>x.community_units),
    ...(coordinators||[]).map(x=>x.community_units)
   ].filter(Boolean);
  }

  const unique=[
   ...new Map(
    candidates
     .filter(x=>x.registration_status==="approved")
     .map(x=>[x.id,x])
   ).values()
  ];

  const permitted=[];

  for(const unit of unique){
   const {data,error}=await db.rpc(
    "is_community_unit_coordinator",
    {p_unit_id:unit.id}
   );

   if(error)throw error;

   if(state.isAdmin||data===true){
    permitted.push(unit);
   }
  }

  if(!permitted.length){
   throw new Error(
    "No approved community unit is assigned to your account with report-submission permission."
   );
  }

  state.units=permitted;

  const select=$("unit");
  select.replaceChildren();

  permitted.forEach(u=>{
   const o=document.createElement("option");
   o.value=u.id;
   o.textContent=u.unit_name;
   select.append(o);
  });

  state.unitId=permitted[0].id;

  $("reportPanel").classList.remove("hidden");

  $("access").textContent=
   "Access verified. Your report will be submitted to the selected community for central review.";
 }

 async function submitActivity(e){
  e.preventDefault();
  message("");

  const title=$("activityTitle").value.trim();
  const content=$("activityContent").value.trim();
  const date=$("activityDate").value;

  if(title.length<3||content.length<10||!date){
   message(
    "Please complete all required fields. Report details must be at least 10 characters.",
    "error"
   );
   return;
  }

  const {error}=await db.rpc(
   "submit_community_unit_activity_report",
   {
    p_unit_id:state.unitId,
    p_title:title,
    p_report_content:content,
    p_report_type:$("activityType").value,
    p_report_date:date,
    p_event_id:null
   }
  );

  if(error)throw error;

  $("activityForm").reset();

  message(
   "Activity report submitted successfully for central review.",
   "success"
  );
 }

 async function submitFinancial(e){
  e.preventDefault();
  message("");

  const start=$("periodStart").value;
  const end=$("periodEnd").value;
  const income=Number($("income").value);
  const expenses=Number($("expenses").value);
  const title=$("financialTitle").value.trim();

  if(
   title.length<3||
   !start||
   !end||
   end<start||
   !Number.isFinite(income)||
   !Number.isFinite(expenses)||
   income<0||
   expenses<0
  ){
   message(
    "Check the title, reporting dates and non-negative amounts.",
    "error"
   );
   return;
  }

  const {error}=await db.rpc(
   "submit_community_unit_financial_report",
   {
    p_unit_id:state.unitId,
    p_report_title:title,
    p_period_start:start,
    p_period_end:end,
    p_total_income:income,
    p_total_expenses:expenses,
    p_currency_code:"NGN",
    p_report_notes:$("financialNotes").value.trim()||null
   }
  );

  if(error)throw error;

  $("financialForm").reset();

  message(
   "Financial report submitted successfully for central review.",
   "success"
  );
 }

 async function init(){
  try{
   if(!db)throw new Error("Database connection unavailable.");

   const {data,error}=await db.auth.getSession();
   if(error)throw error;

   state.user=data.session?.user;

   if(!state.user){
    location.replace("index.html");
    return;
   }

   const {data:admin,error:adminError}=await db.rpc(
    "is_platform_admin"
   );

   if(adminError)throw adminError;

   state.isAdmin=admin===true;

   await loadUnits();

  }catch(e){
   $("access").textContent=
    e.message||"Unable to verify report access.";

   $("access").className="error";
  }
 }

 $("unit").addEventListener(
  "change",
  ()=>state.unitId=$("unit").value
 );

 document.querySelectorAll("[data-tab]").forEach(b=>
  b.addEventListener("click",()=>activate(b.dataset.tab))
 );

 $("activityForm").addEventListener(
  "submit",
  e=>submitActivity(e).catch(
   err=>message(err.message||"Report submission failed.","error")
  )
 );

 $("financialForm").addEventListener(
  "submit",
  e=>submitFinancial(e).catch(
   err=>message(err.message||"Report submission failed.","error")
  )
 );

 $("back").addEventListener(
  "click",
  ()=>location.href="dashboard.html"
 );

 $("logout").addEventListener("click",async()=>{
  const {error}=await db.auth.signOut();

  if(error){
   message(error.message,"error");
   return;
  }

  location.href="index.html";
 });

 activate(
  location.hash==="#financial"?"financial":"activity"
 );

 init();
})();
