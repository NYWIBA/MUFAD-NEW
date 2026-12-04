
(() => {
  "use strict";
  const db = window.supabaseClient;
  const $ = id => document.getElementById(id);
  const state = { user:null, isAdmin:false, unitId:null, units:[], canManage:false, announcements:[], events:[], activeTab:"announcements" };
  const esc = value => String(value ?? "");
  const setMessage = (id, message, type="") => { const el=$(id); el.textContent=message; el.className="message"+(type?" "+type:""); };
  const localDate = value => { if(!value)return ""; const d=new Date(value); return Number.isNaN(d.getTime())?"":d.toLocaleString([], {dateStyle:"medium",timeStyle:"short"}); };
  const inputDate = value => { if(!value)return ""; const d=new Date(value); const pad=n=>String(n).padStart(2,"0"); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const empty = (message) => `<div class="empty">${message}</div>`;
  function node(tag, className, text){ const el=document.createElement(tag); if(className)el.className=className; if(text!==undefined)el.textContent=text; return el; }
  function renderAnnouncementCards(target, rows, manage=false){
    const root=$(target); root.replaceChildren();
    if(!rows.length){root.innerHTML=empty(manage?"No announcements have been created for this community yet.":"There are no published announcements at the moment.");return;}
    rows.forEach(row=>{
      const card=node("article","item"), head=node("div","item-head"), titleWrap=node("div"), title=node("h3","",row.title), pill=node("span","pill "+row.publication_status,row.publication_status), meta=node("div","meta",`Updated ${localDate(row.updated_at||row.created_at)}`), body=node("p","",row.content);
      titleWrap.append(title,meta);head.append(titleWrap,pill);card.append(head,body);
      if(manage){const actions=node("div","actions");const edit=node("button","btn secondary","Edit");edit.type="button";edit.addEventListener("click",()=>editAnnouncement(row));actions.append(edit);
        if(row.publication_status!=="published"){const publish=node("button","btn blue","Publish");publish.type="button";publish.addEventListener("click",()=>saveAnnouncementStatus(row,"published"));actions.append(publish);}
        if(row.publication_status!=="archived"){const archive=node("button","btn danger","Archive");archive.type="button";archive.addEventListener("click",()=>saveAnnouncementStatus(row,"archived"));actions.append(archive);}
        if(row.publication_status==="archived"){const draft=node("button","btn secondary","Return to draft");draft.type="button";draft.addEventListener("click",()=>saveAnnouncementStatus(row,"draft"));actions.append(draft);}
        card.append(actions);
      }
      root.append(card);
    });
  }
  function renderEventCards(target, rows, manage=false){
    const root=$(target);root.replaceChildren();
    if(!rows.length){root.innerHTML=empty(manage?"No events have been created for this community yet.":"There are no published events at the moment.");return;}
    rows.forEach(row=>{
      const card=node("article","item"),head=node("div","item-head"),wrap=node("div"),title=node("h3","",row.title),meta=node("div","meta",`${row.event_type} · ${localDate(row.starts_at)}${row.location?" · "+row.location:""}`),pill=node("span","pill "+row.event_status,row.event_status);
      wrap.append(title,meta);head.append(wrap,pill);card.append(head);
      if(row.description)card.append(node("p","",row.description));
      if(manage){const actions=node("div","actions"),edit=node("button","btn secondary","Edit");edit.type="button";edit.addEventListener("click",()=>editEvent(row));actions.append(edit);
        const choices=["planned","published","completed","cancelled"].filter(x=>x!==row.event_status);
        choices.forEach(status=>{const b=node("button",status==="cancelled"?"btn danger":"btn secondary",status[0].toUpperCase()+status.slice(1));b.type="button";b.addEventListener("click",()=>saveEventStatus(row,status));actions.append(b);});card.append(actions);
      }
      root.append(card);
    });
  }
  async function getUnitMemberships(){
    const {data,error}=await db.from("community_unit_memberships").select("unit_id,membership_status,community_units(id,unit_name,unit_type,registration_status)").eq("user_id",state.user.id).eq("membership_status","approved");
    if(error)throw error;
    return (data||[]).filter(x=>x.community_units?.registration_status==="approved");
  }
  async function loadUnits(){
    if(state.isAdmin){const {data,error}=await db.from("community_units").select("id,unit_name,unit_type,registration_status").eq("registration_status","approved").order("unit_name");if(error)throw error;state.units=data||[];}
    else {
      const memberships=await getUnitMemberships();
      const {data:coordinators,error}=await db.from("community_unit_coordinators").select("unit_id,community_units(id,unit_name,unit_type,registration_status)").eq("user_id",state.user.id);
      if(error)throw error;
      const combined=[...memberships.map(x=>x.community_units),...(coordinators||[]).map(x=>x.community_units)].filter(Boolean).filter(x=>x.registration_status==="approved");
      state.units=[...new Map(combined.map(x=>[x.id,x])).values()];
    }
    if(!state.units.length)throw new Error("No approved community membership or approved community unit is available for this account.");
    const select=$("unitSelect");select.replaceChildren();state.units.forEach(unit=>{const o=document.createElement("option");o.value=unit.id;o.textContent=unit.unit_name;select.append(o);});
    state.unitId=state.units[0].id;select.value=state.unitId;$("unitToolbar").classList.remove("hidden");
  }
  async function checkManagement(){if(!state.isAdmin){const {data,error}=await db.rpc("is_community_unit_coordinator",{p_unit_id:state.unitId});if(error)throw error;state.canManage=data===true;}else state.canManage=true;
    $("managementPanel").classList.toggle("hidden",!state.canManage);
    $("accessNotice").textContent=state.canManage?"Your access is verified. You can view community activities and manage content for the selected community.":"Your approved community membership is verified. You can view published announcements and events.";
  }
  async function loadData(){
    const [a,e]=await Promise.all([
      db.from("community_unit_announcements").select("id,unit_id,title,content,publication_status,created_at,updated_at,published_at").eq("unit_id",state.unitId).order("updated_at",{ascending:false}),
      db.from("community_unit_events").select("id,unit_id,title,description,event_type,location,starts_at,ends_at,event_status,created_at,updated_at").eq("unit_id",state.unitId).order("starts_at",{ascending:true})
    ]);
    if(a.error)throw a.error;if(e.error)throw e.error;
    state.announcements=a.data||[];state.events=e.data||[];
    const visibleA=state.canManage?state.announcements:state.announcements.filter(x=>x.publication_status==="published");
    const visibleE=state.canManage?state.events:state.events.filter(x=>x.event_status==="published");
    renderAnnouncementCards("announcementList",visibleA);renderEventCards("eventList",visibleE);
    if(state.canManage){renderAnnouncementCards("managedAnnouncements",state.announcements,true);renderEventCards("managedEvents",state.events,true);}
  }
  async function selectUnit(){state.unitId=$("unitSelect").value;await checkManagement();await loadData();}
  function editAnnouncement(row){$("announcementId").value=row.id;$("announcementTitle").value=row.title;$("announcementContent").value=row.content;$("saveAnnouncement").textContent="Save changes";$("publishAnnouncement").textContent="Save & publish";$("cancelAnnouncementEdit").classList.remove("hidden");window.scrollTo({top:$("announcementForm").getBoundingClientRect().top+window.scrollY-80,behavior:"smooth"});}
  function resetAnnouncement(){$("announcementForm").reset();$("announcementId").value="";$("saveAnnouncement").textContent="Save draft";$("publishAnnouncement").textContent="Publish announcement";$("cancelAnnouncementEdit").classList.add("hidden");}
  async function submitAnnouncement(publish){
    if(!state.canManage)throw new Error("You are not authorised to manage this community.");
    const id=$("announcementId").value,title=$("announcementTitle").value.trim(),content=$("announcementContent").value.trim();if(!title||!content)throw new Error("Enter both an announcement title and its details.");
    if(id){const {error}=await db.rpc("manage_community_unit_announcement",{p_announcement_id:id,p_title:title,p_content:content,p_publication_status:publish?"published":"draft"});if(error)throw error;}
    else {const {error}=await db.rpc("create_community_unit_announcement",{p_unit_id:state.unitId,p_title:title,p_content:content,p_publish:publish});if(error)throw error;}
    resetAnnouncement();setMessage("announcementFormMessage",publish?"Announcement published successfully.":"Announcement saved as a draft.","success");await loadData();
  }
  async function saveAnnouncementStatus(row,status){try{const {error}=await db.rpc("manage_community_unit_announcement",{p_announcement_id:row.id,p_title:row.title,p_content:row.content,p_publication_status:status});if(error)throw error;setMessage("pageMessage",`Announcement ${status} successfully.`,"success");await loadData();}catch(e){setMessage("pageMessage",e.message||"Unable to update announcement.","error");}}
  function editEvent(row){$("eventId").value=row.id;$("eventTitle").value=row.title;$("eventType").value=row.event_type;$("eventStart").value=inputDate(row.starts_at);$("eventEnd").value=inputDate(row.ends_at);$("eventLocation").value=row.location||"";$("eventDescription").value=row.description||"";$("saveEvent").textContent="Save changes";$("publishEvent").textContent="Save & publish";$("cancelEventEdit").classList.remove("hidden");window.scrollTo({top:$("eventForm").getBoundingClientRect().top+window.scrollY-80,behavior:"smooth"});}
  function resetEvent(){$("eventForm").reset();$("eventId").value="";$("saveEvent").textContent="Save as planned";$("publishEvent").textContent="Publish event";$("cancelEventEdit").classList.add("hidden");}
  async function submitEvent(publish){
    if(!state.canManage)throw new Error("You are not authorised to manage this community.");
    const id=$("eventId").value,title=$("eventTitle").value.trim(),type=$("eventType").value,location=$("eventLocation").value.trim()||null,description=$("eventDescription").value.trim()||null,start=$("eventStart").value,end=$("eventEnd").value;
    if(!title||!start)throw new Error("Enter an event title and start date/time.");const startsAt=new Date(start),endsAt=end?new Date(end):null;if(Number.isNaN(startsAt.getTime())||(endsAt&&Number.isNaN(endsAt.getTime())))throw new Error("Enter valid event dates.");if(endsAt&&endsAt<=startsAt)throw new Error("The event end must be later than its start.");
    if(id){const {error}=await db.rpc("manage_community_unit_event",{p_event_id:id,p_title:title,p_description:description,p_event_type:type,p_location:location,p_starts_at:startsAt.toISOString(),p_ends_at:endsAt?endsAt.toISOString():null,p_event_status:publish?"published":"planned"});if(error)throw error;}
    else {const {error}=await db.rpc("create_community_unit_event",{p_unit_id:state.unitId,p_title:title,p_description:description,p_event_type:type,p_location:location,p_starts_at:startsAt.toISOString(),p_ends_at:endsAt?endsAt.toISOString():null,p_publish:publish});if(error)throw error;}
    resetEvent();setMessage("eventFormMessage",publish?"Event published successfully.":"Event saved as planned.","success");await loadData();
  }
  async function saveEventStatus(row,status){try{const {error}=await db.rpc("manage_community_unit_event",{p_event_id:row.id,p_title:row.title,p_description:row.description||null,p_event_type:row.event_type,p_location:row.location||null,p_starts_at:row.starts_at,p_ends_at:row.ends_at||null,p_event_status:status});if(error)throw error;setMessage("pageMessage",`Event updated to ${status}.`,"success");await loadData();}catch(e){setMessage("pageMessage",e.message||"Unable to update event.","error");}}
  function activateTab(tab){state.activeTab=tab;$("memberAnnouncements").classList.toggle("hidden",tab!=="announcements");$("memberEvents").classList.toggle("hidden",tab!=="events");document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));}
  async function init(){if(!db){setMessage("pageMessage","Database connection is unavailable.","error");return;}try{const {data,error}=await db.auth.getSession();if(error)throw error;if(!data.session?.user){location.href="index.html";return;}state.user=data.session.user;const {data:admin,error:adminError}=await db.rpc("is_platform_admin");if(adminError)throw adminError;state.isAdmin=admin===true;await loadUnits();await selectUnit();$("memberAnnouncements").classList.remove("hidden");activateTab(location.hash==="#memberEvents"?"events":"announcements");if(location.hash==="#eventManager"&&state.canManage){document.querySelector('[data-manage="events"]')?.click();}}catch(e){$("accessNotice").textContent=e.message||"Unable to verify community access.";$("accessNotice").style.background="#fff0f0";$("accessNotice").style.color="#9c2525";setMessage("pageMessage",e.message||"Unable to load community activities.","error");}}
  $("dashboardButton").addEventListener("click",()=>location.href="dashboard.html");
  $("logoutButton").addEventListener("click",async()=>{if(!confirm("Are you sure you want to log out?"))return;const {error}=await db.auth.signOut();if(error){setMessage("pageMessage",error.message,"error");return;}location.href="index.html";});
  $("unitSelect").addEventListener("change",()=>selectUnit().catch(e=>setMessage("pageMessage",e.message,"error")));
  document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>activateTab(b.dataset.tab)));
  document.querySelectorAll("[data-manage]").forEach(b=>b.addEventListener("click",()=>{const tab=b.dataset.manage;$("announcementManager").classList.toggle("hidden",tab!=="announcements");$("eventManager").classList.toggle("hidden",tab!=="events");document.querySelectorAll("[data-manage]").forEach(x=>x.classList.toggle("active",x===b));}));
  $("announcementForm").addEventListener("submit",e=>{e.preventDefault();submitAnnouncement(false).catch(err=>setMessage("announcementFormMessage",err.message||"Unable to save announcement.","error"));});
  $("publishAnnouncement").addEventListener("click",()=>submitAnnouncement(true).catch(err=>setMessage("announcementFormMessage",err.message||"Unable to publish announcement.","error")));
  $("cancelAnnouncementEdit").addEventListener("click",resetAnnouncement);
  $("eventForm").addEventListener("submit",e=>{e.preventDefault();submitEvent(false).catch(err=>setMessage("eventFormMessage",err.message||"Unable to save event.","error"));});
  $("publishEvent").addEventListener("click",()=>submitEvent(true).catch(err=>setMessage("eventFormMessage",err.message||"Unable to publish event.","error")));
  $("cancelEventEdit").addEventListener("click",resetEvent);
  init();
})();
