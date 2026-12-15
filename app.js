/* PantryPal • interface controller
   Each page draws from the same local records. Strings entered by people
   are escaped before insertion into HTML. The model handles scheduling. */
(() => {
  "use strict";
  const P = Planner, {icon} = Art;
  const $ = selector => document.querySelector(selector);
  const main = $("#main"), modal = $("#modal");
  const key = "pantrypal.accounts.v2";
  const pages = {browse:"Find drives",mine:"My shifts",organize:"Organizer",reports:"Reports"};
  const symbols = {browse:"compass",mine:"calendar",organize:"organizer",reports:"report"};
  const text = value => String(value).replace(/[&<>"']/g, ch =>
    ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const token = () => crypto.randomUUID?.() || "id"+Date.now()+Math.random().toString(36).slice(2);
  const person = id => data.people.find(p=>p.id===id);
  const current = () => person(data.current);
  const driveById = id => data.drives.find(d=>d.id===id);
  const initials = name => name.split(/\s+/).slice(0,2).map(part=>[...part][0]).join("").toUpperCase();
  const fmt = (d,opts) => P.at(d).toLocaleDateString("en-US",opts);
  const dateLabel = d => fmt(d,{weekday:"short",month:"short",day:"numeric",year:"numeric"});
  const timeLabel = time => P.at("2026-01-01",time).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
  const times = d => timeLabel(d.start)+" – "+timeLabel(d.end);
  const hours = minutes => Number((minutes/60).toFixed(2));
  const plural = (count,word) => count+" "+word+(count===1?"":"s");
  const avatar = p => `<span class="avatar" aria-hidden="true">${p?text(initials(p.name)):icon("plus",17)}</span>`;
  const tag = (label,color="") => `<span class="tag ${color}">${text(label)}</span>`;
  const errorBox = '<p class="error" role="alert"></p>';
  const button = (action,label,css="outline",id="",symbol="") =>
    `<button type="button" data-do="${action}" data-id="${id}" class="${css}">${symbol?icon(symbol,17):""}${text(label)}</button>`;
  const options = (list,value) => list.map(item=>{
    const [id,label] = Array.isArray(item)?item:[item,item];
    return `<option value="${text(id)}" ${id===value?"selected":""}>${text(label)}</option>`;
  }).join("");
  const field = (label,name,value="",type="text",extra="") =>
    `<label>${label}<input name="${name}" type="${type}" value="${text(value)}" ${extra}></label>`;
  const select = (label,name,items,value="") => `<label>${label}<select name="${name}">${options(items,value)}</select></label>`;
  const filter = (name,label,symbol,items,value) => `<label class="control">${icon(symbol,17)}
    <select id="${name}" aria-label="${label}">${options(items,value)}</select>${icon("down",16)}</label>`;
  const search = (id,label,value="") => `<label class="control">${icon("search",18)}
    <input id="${id}" type="search" aria-label="${label}" value="${text(value)}" placeholder="${label}"></label>`;
  const tabs = (action,list,active) => `<div class="tabs">${Object.entries(list).map(([id,label]) =>
    `<button data-do="${action}" data-id="${id}" aria-pressed="${active===id}">${label}</button>`).join("")}</div>`;
  const bar = d => `<span class="track" role="img" aria-label="${d.roster.length} of ${d.capacity} spots filled">
    <i style="width:${100*d.roster.length/d.capacity}%"></i></span>`;
  const empty = (title,hint,action="") => `<div class="empty">${icon("heart",29)}<h3>${text(title)}</h3>
    <p>${text(hint)}</p>${action}</div>`;
  const heading = (title,detail,buttons="") => `<div class="between pageHead"><div><h1>${text(title)}</h1>
    <p>${text(detail)}</p></div><div class="row">${buttons}</div></div>`;
  function table(labels,rows,caption) {
    return `<div class="tablebox" tabindex="0" role="region" aria-label="${text(caption)}">
      <table><thead><tr>${labels.map(s=>`<th scope="col">${s}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }

  // Saved data has no active identity. A reload or sign out returns to sign in.
  const A=Accounts;
  let data=A.fresh(), sample=null, user=null, lastSaved=null, locked=false, busy=false;
  const manager=()=>A.isManager(user);
  const myDrives=()=>A.managed(data,user).drives;
  function warning(message="") {
    $("#warning").hidden=!message;
    $("#warning").textContent=message;
  }
  function loadLocal() {
    warning();
    locked=false;
    try {
      lastSaved=localStorage.getItem(key);
      data=lastSaved===null ? A.fresh() : A.validate(JSON.parse(lastSaved));
      data.current="";
    } catch {
      locked=true;
      data=A.fresh();
      warning("Local storage is unavailable or invalid. Existing records are untouched. Open a normal browser window or try a demo.");
    }
  }
  function persist(next) {
    A.validate(next,data.demo);
    if (data.demo) { sample=next; return; }
    if (locked) throw Error("Local saving is unavailable. Reload or try a demo.");
    const raw=JSON.stringify({...next,current:""});
    let previous;
    try { previous=localStorage.getItem(key); }
    catch { throw Error("Browser storage is disabled. Turn on local storage and reopen the file."); }
    if (previous!==lastSaved) throw Error("Records changed in another window. Reload and sign in again.");
    try { localStorage.setItem(key,raw); }
    catch { throw Error("Could not save. Check browser storage space and permissions."); }
    lastSaved=raw;
  }
  function enter(db,account) {
    if (modal.open) closeDialog();
    data=db;
    user=account;
    data.current=manager()?"":user.id;
    personalTab=adminTab="upcoming";
    adminSearch="";
    browse={role:"",when:"",q:""};
    filters={from:"",to:"",role:"",id:""};
    group="drives";
    warning();
    go(manager()?"organize":"browse");
  }
  function signOut() {
    if (modal.open) closeDialog();
    modal.innerHTML="";
    onDialogInput=onConfirm=onSubmit=returnFocus=null;
    user=null;
    $("#notice").textContent="";
    loadLocal();
    renderAuth();
    window.scrollTo(0,0);
    main.focus({preventScroll:true});
  }
  function tryDemo(role) {
    sample??=A.demo();
    enter(sample,sample.accounts.find(a=>a.role===role));
  }
  function renderAuth(create=false) {
    document.title=(create?"Create account":"Sign in")+" • PantryPal";
    $("#top").innerHTML=`<div class="brand line">${Art.brand()}PantryPal</div>
      <div class="row">${button("help","Help","link","","help")}</div>`;
    $("#foot").className="wrap between";
    $("#foot").innerHTML=`<span class="line">${icon("offline",17)} Local to this browser</span>
      <div class="row">${!locked && !data.accounts.length?button("restore","Restore backup","link"):""}${button("docs","Project guide","link")}</div>`;
    main.innerHTML=`<section class="welcome">
      <div class="welcomeArt"><div><h1>Food drives start<br>with people.</h1>
        <p>Find a shift that fits your day or bring a team together to help your community.</p></div>${Art.banner()}</div>
      <div class="gate">
        <h2>${create?"Create an account":"Welcome back"}</h2>
        <p class="muted">${create?"Choose how you’ll use PantryPal on this laptop.":"Sign in to your local PantryPal account."}</p>
        <form class="stack" id="authForm" data-mode="${create?"create":"login"}">
          ${create?`<fieldset><legend>Account type</legend><div class="choice">
            <label><input type="radio" name="role" value="volunteer" checked><span>${icon("heart",17)} Volunteer</span></label>
            <label><input type="radio" name="role" value="manager"><span>${icon("organizer",17)} Nonprofit manager</span></label>
          </div></fieldset>
          <div id="orgRow" hidden>${field("Nonprofit name","organization","","text",'maxlength="55" autocomplete="organization"')}</div>
          ${field("Full name","name","","text",'required maxlength="55" autocomplete="name"')}`:""}
          ${field("Email","email","","email",'required maxlength="120" autocomplete="username" placeholder="you@example.org"')}
          ${field("Password","password","","password",'required maxlength="128" autocomplete="'+(create?"new":"current")+'-password" placeholder="'+(create?"At least 8 characters":"Your password")+'"')}
          ${create?`${field("Confirm password","confirm","","password",'required maxlength="128" autocomplete="new-password"')}
             <label class="check consent" id="consentRow"><input type="checkbox" name="discoverable">Let local managers find me by name, email and availability for open shifts.</label>
             <small>Use a unique practice password. Accounts stay in this browser and have no email reset.</small>`:""}
          ${errorBox}
          <button type="submit" class="btn">${create?"Create account":"Sign in"} ${icon("arrow",17)}</button>
        </form>
        <div class="gateSwitch">${create?"Already registered?":"New to PantryPal?"} ${button(create?"login":"signup",create?"Sign in":"Create account","link")}</div>
        ${create?"":`<div class="tryDemo"><b>Try a demo</b><small>Fictional records · resets on reload</small>
          <div class="pair">${button("demoVolunteer","Volunteer","outline","","heart")}${button("demoManager","Nonprofit manager","outline","","organizer")}</div></div>`}
      </div></section>`;
  }
  function chooseRole(form) {
    const nonprofit=form.elements.role.value==="manager";
    $("#orgRow").hidden=!nonprofit;
    form.elements.organization.required=nonprofit;
    $("#consentRow").hidden=nonprofit;
    form.elements.discoverable.disabled=nonprofit;
  }
  async function authenticate(form) {
    if (locked) return fail("Could not open local records. Try a demo or reopen the file in a normal browser window.");
    if (!globalThis.crypto?.subtle) return fail("Use a current browser with Web Crypto enabled or try a demo.");
    const fields=Object.fromEntries(new FormData(form));
    if (form.dataset.mode==="create") {
      const draft=structuredClone(data);
      const created=await A.register(draft,fields);
      persist(draft);
      enter(draft,created);
      if (!manager()) editPerson(created.id);
      else toast("Your nonprofit manager account is ready.");
    } else {
      const account=await A.signIn(data,fields.email,fields.password);
      enter(data,account);
    }
  }
  function accountMenu() {
    show("My account",`<div class="stack"><div class="row">${avatar(user)}<div class="wrapText"><h3>${text(user.name)}</h3>
      <small>${text(user.email)}</small></div></div><div class="tags">${tag(A.roleName(user.role))}${data.demo?tag("Demo","blue"):""}</div>
      ${manager()?`<p>${text(user.organization)}</p>`:""}
      ${manager()?button("editManager","Edit manager profile"):button("editPerson","Edit profile & availability","outline",user.id)}
      ${data.demo?button("otherDemo",manager()?"Switch to volunteer demo":"Switch to manager demo"):button("password","Change password")}
      ${button("settings","Data & settings","outline","","settings")}${button("logout","Sign out","btn")}</div>`);
  }
  function managerProfile() {
    show("Edit manager profile",`<form class="stack">
      ${field("Full name","name",user.name,"text",'required maxlength="55"')}
      ${field("Nonprofit name","organization",user.organization,"text",'required maxlength="55"')}
      ${field("Email","email",user.email,"email",'required maxlength="120"')}
      ${errorBox}<button class="btn" type="submit">Save changes</button></form>`);
    onSubmit=values=>{
      const profile={...user,name:values.get("name").trim(),email:values.get("email").trim().toLowerCase(),
        organization:values.get("organization").trim()};
      const error=A.identityError(data,profile);
      if (error) return fail(error);
      change(draft=>Object.assign(draft.accounts.find(a=>a.id===user.id),profile),"Manager profile updated.");
    };
  }
  function changePassword() {
    show("Change password",`<form class="stack">
      ${field("Current password","old","","password",'required autocomplete="current-password"')}
      ${field("New password","password","","password",'required maxlength="128" autocomplete="new-password"')}
      ${field("Confirm new password","confirm","","password",'required maxlength="128" autocomplete="new-password"')}
      ${errorBox}<button type="submit" class="btn">Update password</button></form>`);
    onSubmit=async values=>{
      const error=A.passwordError(values.get("password"),values.get("confirm"));
      if (error) return fail(error);
      if (!await A.verify(user,values.get("old"))) return fail("Current password is incorrect.");
      const updated=await A.credentials(values.get("password"));
      change(draft=>Object.assign(draft.accounts.find(a=>a.id===user.id),updated),"Password changed.");
    };
  }
  function settings() {
    show("Data & settings",`<div class="stack">
      ${data.demo?`<p class="info">Demo changes last until you reload. Switch demo roles here or sign out to return to your own records.</p>
        ${button("otherDemo",manager()?"Switch to volunteer demo":"Switch to manager demo")}
        ${button("resetDemo","Restart demo","outline")}`:`<p class="info">Accounts, signups and reports stay in this browser and file location. Use only on a trusted laptop. Clearing browser storage can remove all records.</p>
        ${A.canBackup(data,user)?`<p>As the first local manager, you can export a password-protected backup of this entire device. Keep it private.</p>${button("backup","Create backup","btn","","download")}`:
        "<p>The first nonprofit manager on this device can back up the workspace.</p>"}`}
        ${button("docs","Project guide & source","link")}</div>`);
  }
  function archive(restore) {
    show(restore?"Restore a backup":"Create a backup",`<form class="stack">
      <p>${restore?"Choose a PantryPal 2 backup. Restoring is available only before the first account is created.":"Choose a separate passphrase. The backup contains all accounts, rosters and password verifiers on this device."}</p>
      ${restore?'<label>Backup file<input type="file" name="archive" accept=".json" required></label>':""}
      ${field("Backup passphrase","pass","","password",'required maxlength="128" autocomplete="off"')}
      ${restore?"":field("Confirm passphrase","confirm","","password",'required autocomplete="off"')}
      ${errorBox}<button class="btn" type="submit">${restore?"Restore and sign in":"Download backup"}</button></form>`);
    onSubmit=async values=>{
      const pass=values.get("pass");
      if (restore) {
        if (data.accounts.length || user || locked) return fail("Only an empty workspace can restore records.");
        const file=values.get("archive");
        if (file.size>10000000) return fail("Choose a backup smaller than 10 MB.");
        let restored;
        try { restored=await A.unseal(await file.text(),pass); }
        catch { return fail("Check the backup file and passphrase. No changes were saved."); }
        persist(restored);
        signOut();
        toast("Backup restored. Sign in with your original account.");
      } else {
        const error=A.passwordError(pass,values.get("confirm"));
        if (error) return fail(error);
        const archiveText=await A.seal(data,user,pass);
        download("PantryPal-Backup-"+P.offset(0)+".json",archiveText,"application/json");
        closeDialog();
      }
    };
  }

  let page="browse",personalTab="upcoming",adminTab="upcoming",adminSearch="";
  let browse={q:"",role:"",when:""};
  let filters={from:"",to:"",role:"",id:""};
  let group="drives",toastTimer,onSubmit,onDialogInput,onConfirm,returnFocus;
  function toast(message) {
    clearTimeout(toastTimer);
    $("#notice").textContent=message;
    toastTimer=setTimeout(()=>{ $("#notice").textContent=""; },3300);
  }
  function fail(message) {
    const box=modal.open?modal.querySelector(".error"):$("#main .error");
    if (box) { box.textContent=message; box.scrollIntoView({block:"nearest"}); }
    else toast(message);
  }
  function closeDialog() {
    if (modal.open) modal.close();
    if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
    else main.focus({preventScroll:true});
  }
  function show(title,body,wide=false) {
    if (!modal.open) returnFocus=document.activeElement;
    onSubmit=onDialogInput=onConfirm=null;
    modal.className=wide?"wide":"";
    modal.innerHTML=`<div class="line title"><h2 id="modalTitle" tabindex="-1">${text(title)}</h2>
      <button class="round" data-do="close" aria-label="Close dialog">${icon("close")}</button></div>${body}`;
    if (!modal.open) modal.showModal();
    modal.scrollTop=0;
    $("#modalTitle").focus({preventScroll:true});
  }
  function confirmChange(title,detail,label,callback) {
    show(title,`<p>${text(detail)}</p>${errorBox}<div class="actions">${button("close","Keep records")}
      ${button("confirm",label,"danger")}</div>`);
    onConfirm=callback;
  }
  // Work on a copy. A failed operation leaves the original records intact.
  function change(fn,message,after) {
    const draft=JSON.parse(JSON.stringify(data));
    fn(draft);
    try { persist(draft); }
    catch (e) { return fail(e.message); }
    data=draft;
    user=data.accounts.find(a=>a.id===user.id);
    const target=modal.open?returnFocus:document.activeElement;
    if (!after && modal.open) closeDialog();
    render();
    if (after) after();
    else {
      const el=[...document.querySelectorAll("main button,header button")].find(b=>
        b.dataset.do===target?.dataset?.do && b.dataset.id===target?.dataset?.id);
      (el||main).focus({preventScroll:true});
      if (message) toast(message);
    }
  }
  function render() {
    const p=user;
    $("#top").innerHTML=`<button class="brand" data-do="go" data-id="${A.pages(user)[0]}" aria-label="PantryPal home">${Art.brand()}PantryPal</button>
      <nav aria-label="Main">${A.pages(user).map(k=>`<button class="navItem" data-do="go" data-id="${k}"
        ${page===k?'aria-current="page"':""}>${icon(symbols[k])}${pages[k]}</button>`).join("")}</nav>
      <div id="tools" class="line"><button class="round" data-do="help" aria-label="Help and questions" title="Help">${icon("help",23)}</button>
      <button class="account" data-do="profiles" aria-label="Account for ${text(user.name)}">
      ${avatar(p)}<span class="who"><span class="cut">${text(p.name)}</span><small>${A.roleName(p.role)}</small></span>${icon("down",16)}</button></div>`;
    $("#foot").className="wrap between";
    $("#foot").innerHTML=`<span class="line">${icon("offline",16)}${data.demo?"Demo · reload to reset":"Saved on this device"}
      ${data.demo?button("otherDemo",manager()?"Try volunteer demo":"Try manager demo","link"):""}</span><div class="row">${button("appFile","Download app","link","","download")}${button("help","Help & FAQ","link")}
      ${button("settings","Data & settings","link","","settings")}${button("logout","Sign out","link")}</div>`;
    ({browse:renderBrowse,mine:renderPersonal,organize:renderAdmin,reports:renderReports})[page]();
    document.title=pages[page]+" • PantryPal";
  }
  function go(next) {
    if (!A.pages(user).includes(next)) return;
    if (modal.open) closeDialog();
    page=next;
    render();
    main.focus({preventScroll:true});
    window.scrollTo(0,0);
  }

  // A card represents one role at one food drive.
  function card(d) {
    const p=current(),entry=P.booking(d,data.current),saved=p?.saved.includes(d.id);
    const i=d.id==="d5"?4:d.id==="d6"?5:P.roles.indexOf(d.role);
    const remaining=P.spots(d);
    const label=P.ended(d)?({present:hours(P.duration(d))+" hr served",absent:"Absent",pending:"Unmarked"})[entry?.status]||"Ended"
      :P.started(d)?"In progress":entry?"Signed up":remaining?plural(remaining,"spot")+" left":"Full";
    return `<article class="card"><div class="cover c${i}">${Art.card(i)}
      <time class="dateTile" datetime="${d.date}" aria-label="${dateLabel(d.date)}">
        <span>${fmt(d.date,{month:"short"}).toUpperCase()}</span><b>${P.at(d.date).getDate()}</b></time>
      <button class="round save" data-do="save" data-id="${d.id}" aria-pressed="${!!saved}"
        aria-label="Save ${text(d.title)}" title="${saved?"Remove from saved":"Save shift"}">${icon("bookmark",18,saved)}</button>
      </div><div class="cardBody"><h3>${text(d.title)}</h3><div class="meta">
        <div class="line">${icon("pin",17)}<span>${text(d.place)}</span></div>
        <div class="line">${icon("time",17)}<span>${fmt(d.date,{weekday:"short"})} · ${times(d)}</span></div>
        <div class="line">${icon("users",17)}${d.role}</div>
      </div><div class="cardBottom"><div class="capacity">${label}${bar(d)}</div>
        <button class="btn" data-do="detail" data-id="${d.id}" aria-label="View shift for ${text(d.title)}">View shift ${icon("arrow",16)}</button>
      </div></div></article>`;
  }
  function renderBrowse() {
    main.innerHTML=`<section class="hero"><div class="intro"><h1>Find a food drive</h1>
      <p>Discover volunteer shifts that fit your schedule.</p>
      ${button("match","Match me","btn","","spark")}</div>${Art.banner()}</section>
      <div class="browseBar"><h2 class="line">Upcoming drives <span class="count" id="resultCount" aria-live="polite"></span></h2>
      <div class="filters">${search("query","Search drives or locations",browse.q)}
        ${filter("role","Filter by role","users",[["","All roles"],...P.roles],browse.role)}
        ${filter("when","Filter by date","calendar",[["","Any date"],["today","Today"],["week","Next 7 days"],["weekend","Weekends"],["month","Next 30 days"]],browse.when)}
      </div></div><div class="grid" id="cards"></div>`;
    showResults();
  }
  function showResults() {
    const query=browse.q.trim().toLowerCase();
    const list=data.drives.filter(d=>!P.started(d) && (!browse.role || d.role===browse.role)
      && (d.title+" "+d.place+" "+d.role).toLowerCase().includes(query)
      && (!browse.when || (browse.when==="weekend"?[0,6].includes(P.at(d.date).getDay()):
        d.date<=P.offset({today:0,week:6,month:29}[browse.when])))).sort(P.byTime);
    $("#resultCount").textContent=list.length;
    $("#cards").innerHTML=list.length?list.map(card).join(""):
      query||browse.role||browse.when?empty("No drives match","Try a different search, role or date.",button("clearSearch","Clear filters")):
      empty("No upcoming drives","A nonprofit manager can create a drive in this same browser. To see examples, sign out and choose a demo.",button("logout","Sign out"));
  }
  function renderPersonal() {
    const p=current();
    const history=P.report(data,{}).people.find(v=>v.id===p.id);
    const list=data.drives.filter(d=>personalTab==="saved"?p.saved.includes(d.id):
      P.booking(d,p.id) && (personalTab==="past"?P.ended(d):!P.ended(d))).sort(P.byTime);
    if (personalTab==="past") list.reverse();
    main.innerHTML=heading("My shifts",p.name+" · "+hours(history?.minutes||0)+" verified service hours",
      button("editPerson","Edit profile","outline",p.id,"settings"))+
      `<div class="toolbar">${tabs("myTab",{upcoming:"Upcoming",saved:"Saved",past:"History"},personalTab)}</div>
      <div class="grid">${list.length?list.map(card).join(""):empty("Nothing here yet",{
        upcoming:"Choose a drive to reserve a spot.",saved:"Use the bookmark on a drive to save it here.",
        past:"Completed shifts will appear here. Organizers verify attendance."}[personalTab],button("go","Find drives","btn","browse"))}</div>`;
  }
  function details(id) {
    const d=driveById(id),p=current(),entry=P.booking(d,data.current);
    const host=data.accounts.find(a=>a.id===d.owner);
    const error=P.signupError(d,data.current,data.drives);
    let action="";
    if (entry&&P.ended(d)) action=tag(entry.status==="present"?hours(P.duration(d))+" service hours verified":entry.status==="absent"?"Absent":"Awaiting attendance");
    else if (P.started(d)) action=tag(P.ended(d)?"Shift ended":"Shift in progress");
    else if (entry) action=tag("Signed up")+" "+button("cancelShift","Cancel signup","danger",id);
    else if (error) action=`<p class="info">${text(error)}</p>`;
    else action=button("join","Sign up","btn",id,"plus");
    show(d.title,`<div class="stack"><p class="muted">Hosted by ${text(host.organization)}</p><div class="tags">${tag(d.role,"blue")}${tag(hours(P.duration(d))+" hours")}</div>
      <div class="meta"><div class="line">${icon("calendar")}${dateLabel(d.date)}</div>
      <div class="line">${icon("time")}${times(d)}</div>
      <div class="line">${icon("pin")}<span>${text(d.place)}</span></div></div>
      ${d.notes?`<p>${text(d.notes)}</p>`:""}
      <div class="stack"><b>${d.roster.length} of ${d.capacity} spots filled</b>${bar(d)}</div>
      ${p?`<p class="muted">Volunteer · ${text(p.name)}</p>${!entry && !error?`<small>Signing up shares your name and email with the manager of this drive.</small>`:""}`:""}${errorBox}
      </div><div class="actions">${action}</div>`);
  }
  function join(id,personId,admin=false) {
    if (!personId) return;
    const drive=driveById(id);
    const error=P.signupError(drive,personId,data.drives);
    if (error) return fail(error);
    change(draft=>draft.drives.find(d=>d.id===id).roster.push({personId,status:"pending"}),
      "Signed up for "+drive.title+". View it in My shifts.",admin?()=>roster(id):null);
  }
  function removeSignup(id,personId,admin=false) {
    const d=driveById(id);
    confirmChange("Cancel signup?",person(personId).name+" will give up a spot at "+d.title+".","Cancel signup",()=>{
      if (P.started(d)) return fail("This shift has already started.");
      change(draft=>{
        const target=draft.drives.find(x=>x.id===id);
        target.roster=target.roster.filter(r=>r.personId!==personId);
      },"Signup canceled. The spot is open again.",admin?()=>roster(id):null);
    });
  }
  function matches() {
    const p=current();
    if (!p) return;
    const list=P.rankedMatches(data.drives,[p],data.drives);
    show("Your shift matches",`<div class="stack">
      <p>${text(p.name)} · ${p.roles.join(", ")}<br><small>${p.days.length===7?"Every day":p.days.map(i=>P.days[i]).join(", ")} · ${timeLabel(p.from)} – ${timeLabel(p.to)}</small></p>
      <p class="info">All results fit your availability and avoid scheduling conflicts. Preferred roles come first, followed by drives with the highest share of open spots.</p>
      <div class="stack list">${list.map(({drive:d,favorite})=>`<div class="box between">
        <div class="item"><b>${text(d.title)}</b><small>${dateLabel(d.date)} · ${times(d)}</small>
        <small>${d.role} · ${favorite?"Preferred role":"Other role"} · ${P.spots(d)}/${d.capacity} open</small></div>
        ${button("detail","View shift","btn compact",d.id)}</div>`).join("")||
        empty("No available matches","Try widening your hours or choosing another day.")}</div>
        <div>${button("preferences","Edit preferences","link",p.id,"settings")}</div></div>`,true);
  }


  function checks(legend,name,items,selected) {
    return `<fieldset><legend>${legend}</legend><div class="checks">${items.map((label,i)=>{
      const value=name==="days"?i:label;
      return `<label class="check"><input type="checkbox" name="${name}" value="${value}"
        ${selected.includes(value)?"checked":""}>${label}</label>`;
    }).join("")}</div></fieldset>`;
  }
  function editPerson(id="",next="") {
    const p=person(id)||{name:"",email:"",from:"08:00",to:"18:00",days:[0,1,2,3,4,5,6],roles:[...P.roles],saved:[]};
    show(!manager()?"Your availability":id?"Edit volunteer":"Add volunteer",`<form class="stack">
      ${field("Name","name",p.name,"text",'required maxlength="55" autocomplete="off"')}
      ${field("Email","email",p.email,"email",'required maxlength="120" autocomplete="off"')}
      ${checks("Preferred roles","roles",P.roles,p.roles)}
      ${checks("Available days","days",P.days,p.days)}
      <div class="pair">${field("Available from","from",p.from,"time","required")}${field("Until","to",p.to,"time","required")}</div>
      <small>Preferences guide shift recommendations.</small>
      ${manager()?'<small>This record is for a walk-in volunteer without a login. Use a separate email from an existing account.</small>':
        `<label class="check consent"><input type="checkbox" name="discoverable" ${p.discoverable?"checked":""}>Let local managers find me by name, email and availability for open shifts.</label>`}
      ${errorBox}<div class="between">${id&&page==="organize"?button("deletePerson","Remove","danger",id):button("close","Cancel")}
      <button class="btn" type="submit">${id?"Save changes":"Add volunteer"}</button></div></form>`,true);
    onSubmit=values=>{
      const updated={...p,id:id||token(),name:values.get("name").trim(),email:values.get("email").trim().toLowerCase(),
        owner:manager()?user.id:"",discoverable:!manager() && values.has("discoverable"),
        roles:values.getAll("roles"),days:values.getAll("days").map(Number),from:values.get("from"),to:values.get("to")};
      const error=P.personError(updated,data.people);
      if (error) return fail(error);
      if (data.accounts.some(a=>a.id!==updated.id && a.email===updated.email))
        return fail("That email is already linked to an account.");
      change(draft=>{
        if (id) draft.people[draft.people.findIndex(x=>x.id===id)]=updated;
        else draft.people.push(updated);
        if (!manager()) {
          const account=draft.accounts.find(a=>a.id===user.id);
          account.name=updated.name;
          account.email=updated.email;
        }
      },"Volunteer saved.",next==="match"?matches:null);
    };
  }
  function deletePerson(id) {
    if (data.drives.some(d=>P.booking(d,id))) return fail("This profile has a service record. Keep it for reporting or remove upcoming signups first.");
    confirmChange("Remove volunteer?",person(id).name+" and their bookmarks will be removed.","Remove volunteer",()=>{
      change(draft=>{
        draft.people=draft.people.filter(p=>p.id!==id);
      },"Volunteer removed.");
    });
  }

  // The drive editor rechecks existing rosters after a time or capacity edit.
  function renderAdmin() {
    const people=adminTab==="people";
    main.innerHTML=heading("Organizer",user.organization+" · Manage your drives, volunteers and attendance.",
      people?button("addAdmin","Add volunteer","btn","","plus"):button("newDrive","Create drive","btn","","plus"))+
      `<div class="between toolbar">${tabs("adminTab",{upcoming:"Upcoming",past:"Past drives",people:"Volunteers"},adminTab)}
      ${search("adminSearch",people?"Search volunteers":"Search drives",adminSearch)}</div><div id="records"></div>`;
    adminRows();
  }
  function adminRows() {
    const q=adminSearch.trim().toLowerCase();
    if (adminTab==="people") {
      const people=data.people.filter(p=>A.canSee(data,user,p) && (p.name+" "+p.email).toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
      const totals=P.report(A.managed(data,user),{}).people;
      $("#records").innerHTML=people.length?table(["Volunteer","Interests","Availability","Hours","Profile"],people.map(p=>[
        `<strong>${text(p.name)}</strong><small>${text(p.email)}</small>`,p.roles.join(", "),
        `${p.days.length===7?"Every day":p.days.map(i=>P.days[i]).join(", ")}<small>${timeLabel(p.from)} – ${timeLabel(p.to)}</small>`,
        hours(totals.find(t=>t.id===p.id)?.minutes||0),A.canEdit(user,p)?button("editPerson","Edit","outline",p.id):tag("Account","blue")
      ]),"Volunteer directory"):empty("No volunteers found",q?"Try another name or email.":"Add a volunteer to start matching.");
      return;
    }
    const past=adminTab==="past";
    const drives=myDrives().filter(d=>P.ended(d)===past && (d.title+" "+d.place+" "+d.role).toLowerCase().includes(q)).sort(P.byTime);
    if (past) drives.reverse();
    $("#records").innerHTML=drives.length?table(["Food drive","Date and time","Role",past?"Attendance":"Signups","Manage"],drives.map(d=>[
      `<strong>${text(d.title)}</strong><small>${text(d.place)}</small>`,
      `${dateLabel(d.date)}<small>${times(d)}</small>`,tag(d.role,"blue"),
      past?`${d.roster.filter(r=>r.status==="present").length} attended<small>${d.roster.filter(r=>r.status==="pending").length} unmarked</small>`:
        `${d.roster.length} / ${d.capacity}${bar(d)}`,
      `<div class="row">${button("roster",past?"Attendance":"Roster","btn",d.id)}
        ${!P.started(d)?button("editDrive","Edit","outline",d.id):""}</div>`
    ]),"Food drives"):empty("No drives found",q?"Try a different name, role or location.":past?"Finished shifts will appear here.":"Create a food drive to open signups.");
  }
  function editDrive(id="") {
    const d=driveById(id)||{title:"",place:"",date:P.offset(1),start:"09:00",end:"11:00",capacity:10,role:P.roles[0],notes:"",roster:[]};
    if (id && P.started(d)) return toast("A shift that has started cannot be edited.");
    show(id?"Edit food drive":"Create food drive",`<form class="stack">
      ${field("Drive name","title",d.title,"text",'required maxlength="60"')}
      ${field("Location","place",d.place,"text",'required maxlength="85"')}
      <div class="pair">${field("Date","date",d.date,"date",'required min="'+P.offset(0)+'"')}
        ${select("Role","role",P.roles,d.role)}</div>
      <div class="pair">${field("Start","start",d.start,"time","required")}${field("End","end",d.end,"time","required")}</div>
      ${field("Volunteer capacity","capacity",d.capacity,"number",'required min="1" max="500" step="1"')}
      ${field("Instructions (optional)","notes",d.notes,"text",'maxlength="300" placeholder="Where to meet and what to do"')}
      ${id&&d.roster.length?'<small>Tell signed-up volunteers about changes. This app does not send messages.</small>':""}
      ${errorBox}<div class="between">${id?button("deleteDrive","Delete drive","danger",id):button("close","Cancel")}
      <button class="btn" type="submit">${id?"Save changes":"Create drive"}</button></div></form>`,true);
    onSubmit=values=>{
      const updated={...d,id:id||token(),...Object.fromEntries(values),owner:user.id,capacity:Number(values.get("capacity"))};
      for (const k of ["title","place","notes"]) updated[k]=updated[k].trim();
      if (id && P.started(d)) return fail("This shift has already started.");
      const error=P.driveError(updated,data.drives);
      if (error) return fail(error);
      adminTab="upcoming"; adminSearch=""; browse={q:"",role:"",when:""};
      change(draft=>{
        if (id) draft.drives[draft.drives.findIndex(x=>x.id===id)]=updated;
        else draft.drives.push(updated);
      },id?"Drive updated.":"Drive created. Signups are open.");
    };
  }
  function deleteDrive(id) {
    const d=driveById(id);
    confirmChange("Delete this drive?",d.title+" and "+plural(d.roster.length,"signup")+" will be removed. Notify volunteers separately.","Delete drive",()=>{
      if (P.started(d)) return fail("This drive already started.");
      if (filters.id===id) filters.id="";
      change(draft=>{
        draft.drives=draft.drives.filter(x=>x.id!==id);
        draft.people.forEach(p=>p.saved=p.saved.filter(x=>x!==id));
      },"Drive deleted.");
    });
  }
  function roster(id) {
    const d=driveById(id),past=P.ended(d),started=P.started(d);
    const rows=d.roster.map(entry=>{
      const p=person(entry.personId);
      return `<div class="box between"><div class="item"><b>${text(p.name)}</b><small>${text(p.email)}</small></div>
        ${past?`<select class="status" name="${p.id}" aria-label="Attendance for ${text(p.name)}">
          ${options([["pending","Unmarked"],["present","Attended"],["absent","Absent"]],entry.status)}</select>`:
        started?tag("In progress"):`<button type="button" class="link" data-do="removeSignup" data-id="${id}" data-person="${p.id}">Remove</button>`}</div>`;
    }).join("");
    show(d.title,`<div class="stack"><p>${dateLabel(d.date)} · ${times(d)}<br><small>${text(d.place)} · ${d.role}</small></p>
      <div class="between"><h3>${d.roster.length} of ${d.capacity} signed up</h3>
      ${!started&&P.spots(d)?`<div class="row">${button("invite","Download invite","link",id,"download")}${button("recruit","Find volunteers","btn",id,"spark")}</div>`:""}</div>
      ${bar(d)}${past?'<p class="info">Only Attended adds the full shift to service hours. Save after marking attendance.</p>':
      started?'<p class="info">This shift is underway. Open Past drives after it ends to verify attendance.</p>':""}
      <form class="stack list">${rows||'<p class="muted">No signups on this roster.</p>'}${errorBox}
      <div class="actions">${button("close","Close")}${past&&rows?'<button class="btn" type="submit">Save attendance</button>':""}</div></form></div>`,true);
    if (past) onSubmit=values=>change(draft=>{
      draft.drives.find(x=>x.id===id).roster.forEach(r=>r.status=values.get(r.personId));
    },"Attendance saved. Service hours updated.");
  }
  function recruit(id) {
    const d=driveById(id);
    const pool=data.people.filter(p=>A.recruitable(p,user));
    const matches=P.rankedMatches([d],pool,data.drives);
    const candidates=matches.concat(pool.filter(p=>!P.signupError(d,p.id,data.drives)
      && !matches.some(m=>m.person.id===p.id)).map(p=>({person:p,other:true})));
    show("Find volunteers",`<div class="stack"><h3>${text(d.title)} · ${plural(P.spots(d),"spot")} left</h3>
      <p class="info">Matches fit the entire shift. Volunteers already signed up or booked elsewhere are excluded. Get their agreement before adding them.</p>
      ${search("candidate","Search by name or email")}
      <div id="suggestions" class="stack list"></div>${errorBox}<div>${button("roster","Back to roster","link",id,"back")}</div></div>`,true);
    function list(q="") {
      $("#suggestions").innerHTML=candidates.filter(({person:p})=>(p.name+" "+p.email).toLowerCase().includes(q.trim().toLowerCase()))
        .map(({person:p,favorite,other})=>`<div class="box between"><div class="item"><b>${text(p.name)}</b>
        <small>${text(p.email)}</small></div>${other?tag("Outside availability","pink"):tag(favorite?"Role + time match":"Time match",favorite?"":"blue")}
        <button class="outline compact" data-do="assign" data-id="${id}" data-person="${p.id}">Add</button></div>`).join("")
        ||'<p class="muted">No eligible volunteers found. Add profiles in Organizer → Volunteers or download an invite from the roster.</p>';
    }
    list();
    onDialogInput=event=>list(event.target.value);
  }
  function assign(id,pid) {
    const d=driveById(id), p=person(pid);
    show("Confirm volunteer",`<div class="stack"><p>Add <b>${text(p.name)}</b> to <b>${text(d.title)}</b>?</p>
      <p>${dateLabel(d.date)} · ${times(d)}</p>${!P.rankedMatches([d],[p],data.drives).length?
      '<p class="warning">This is outside the volunteer’s usual availability.</p>':""}
      <p>Confirm the volunteer agreed to this shift. No email will be sent.</p>${errorBox}</div>
      <div class="actions">${button("recruit","Back","outline",id)}
        <button class="btn" data-do="confirmed" data-id="${id}" data-person="${pid}">Confirm signup</button></div>`);
  }
  function invitation(id) {
    const d=driveById(id);
    const lines=[d.title,user.organization,"Food drive volunteers needed","",dateLabel(d.date)+" · "+times(d),d.place,d.role+" · "+plural(P.spots(d),"spot")+" open",d.notes,
      "","To request a spot, email "+user.email+" with your name. Wait for confirmation."];
    download("PantryPal-Invitation.txt",lines.join("\n"),"text/plain");
  }


  // Screen, print and CSV all use the same filtered model, so totals agree.
  function renderReports() {
    main.innerHTML=heading("Participation reports",user.organization+" · Staffing, attendance and verified hours.",
      button("csv","Export CSV","outline","","download")+button("print","Print report","btn","","print"))+
      `<form class="panel row reportControl" id="reportFilters">${field("From","from",filters.from,"date")}
      ${field("Through","to",filters.to,"date")}${select("Role","role",[["","All roles"],...P.roles],filters.role)}
      ${select("Drive","id",[["","All drives"],...myDrives().sort(P.byTime).map(d=>[d.id,d.title+" · "+d.date])],filters.id)}
      ${button("resetFilters","Reset","outline")}</form><div class="between toolbar">
      ${tabs("group",{drives:"By drive",people:"By volunteer"},group)}</div><div id="results" class="stack" aria-live="polite"></div>`;
    updateReport();
  }
  function reportData() {
    const {rows,people,total}=P.report(A.managed(data,user),filters);
    const peopleView=group==="people";
    const headings=peopleView?["Volunteer","Signups","Attended","Absent","Unmarked","Hours"]:
      ["Drive","Date","Role","Capacity","Signups","Open","Attended","Absent","Unmarked","Hours"];
    const metrics=r=>[r.present,r.absent,r.pending,hours(r.minutes)];
    const values=peopleView?people.map(r=>[person(r.id).name,r.signed,...metrics(r)]).sort((a,b)=>a[0].localeCompare(b[0])):
      rows.map(r=>[r.drive.title,r.drive.date,r.drive.role,r.capacity,r.signed,r.open,...metrics(r)]);
    const filterLabel=[peopleView?"By volunteer":"By drive",filters.from?"From "+filters.from:"Any start",
      filters.to?"Through "+filters.to:"Any end",filters.role||"All roles",driveById(filters.id)?.title||"All drives"].join(" · ");
    return {headings,values,total,filterLabel,people};
  }
  function validFilters() {
    return (!filters.from||P.validDate(filters.from)) && (!filters.to||P.validDate(filters.to))
      && !(filters.from && filters.to && filters.from>filters.to) && $("#reportFilters").checkValidity();
  }
  function updateReport() {
    if (!validFilters()) {
      $("#results").innerHTML='<p class="warning" role="alert">Choose valid dates with the end on or after the start.</p>';
      return;
    }
    const {total:t,values,headings,filterLabel,people}=reportData();
    const marked=t.present+t.absent;
    const rate=marked?Math.round(100*t.present/marked)+"%":"—";
    const stats=[["Volunteers",people.length],["Open spots",t.open],["Attendance",rate],["Service hours",hours(t.minutes)]];
    $("#results").innerHTML=`<p class="printOnly">PantryPal · ${text(filterLabel)} · Printed ${P.offset(0)}</p>
      <div class="stats">${stats.map(([label,n])=>`<div class="stat">${label}<strong>${n}</strong></div>`).join("")}</div>
      <p class="printNote">${plural(t.signed,"signup")} · ${t.present} attended · ${t.absent} absent · ${t.pending} awaiting attendance</p>
      ${values.length?table(headings,values.map(row=>row.map(text)),"Participation"):
        empty("No matching records","Change the filters or select another grouping.")}
      <p class="printNote">Attendance counts marked records only. Open spots are future vacancies. Each attended shift earns its scheduled hours. Volunteers are counted once per selection.</p>`;
  }
  function download(filename,content,mime) {
    const url=URL.createObjectURL(new Blob([content],{type:mime+";charset=utf-8"}));
    const link=document.createElement("a");
    link.href=url;
    link.download=filename;
    (modal.open?modal:document.body).append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  function csvCell(value) {
    // Escape delimiters and guard cells that a spreadsheet might treat as formulas.
    let s=String(value);
    if (/^\s*[=+\-@]/.test(s)) s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }
  function csv() {
    if (!validFilters()) return updateReport();
    const {headings,values}=reportData();
    if (!values.length) return toast("Choose filters with at least one result.");
    const rows=[headings,...values].map(row=>row.map(csvCell).join(","));
    download("PantryPal-"+group+"-"+P.offset(0)+".csv","\uFEFF"+rows.join("\r\n"),"text/csv");
  }
  function help() {
    const faqs=[
      ["How do I sign up for a drive?","Create or sign in to a Volunteer account. Open Find drives, choose View shift and select Sign up. A bookmark saves a drive without taking a spot."],
      ["How do I change or cancel a signup?","Open My shifts, choose View shift, then Cancel signup. Confirm before the shift starts to reopen the spot. To change shifts, cancel the first and sign up for the other."],
      ["How does Match me work?","It excludes full, booked, conflicting and started shifts. It checks your available days and hours, then puts your favorite roles first. Drives with more unfilled spots as a share of capacity get priority. Change your profile to refine matches."],
      ["How do I recruit volunteers?","Sign in as a nonprofit manager. In Organizer, create a drive for each role and time. Open Roster, then Find volunteers. Confirm the person agrees before adding them. Download invite gives you text to share yourself. The app sends no messages."],
      ["Where do I record attendance and hours?","Once a shift ends, use Organizer → Past drives → Attendance. Mark each person Attended or Absent and save. Only Attended earns the full scheduled time. Unmarked entries are excluded from the attendance rate."],
      ["How can I analyze participation?","Choose Reports and filter by drive, date range or role. Switch between drives and volunteers. Export a CSV for a spreadsheet or print the report to paper or PDF."],
      ["How do I create or switch accounts?","Select Create account and choose Volunteer or Nonprofit manager. Each email can register once. Open your name at the top right to edit your account or sign out. Sign in again to switch users."],
      ["Where are my drives?","Use the same file, browser profile and computer as your manager. New accounts start with a shared local workspace. Each manager sees only their own drives. The volunteer and manager demos share separate fictional records until you reload."],
      ["Who sees my information?","Managers see volunteers who opt into recruiting or join one of their drives. Local browser data can still be inspected by anyone with access to the device. Use practice passwords and fictional data on a trusted laptop."],
      ["How do I save or move data?","The first manager can export an encrypted backup in Data & settings. In an empty copy, use Restore backup on the sign-in page. The HTML itself has no account data. There is no email recovery."],
      ["What accessibility features are available?","Use Tab and Shift+Tab to move, Enter or Space to choose, and Escape to dismiss a dialog. Keyboard focus is outlined. Text identifies statuses alongside color. Use browser zoom to enlarge the layout."]
    ];
    show("Help & FAQ",`<div class="stack"><p>PantryPal helps a food pantry coordinate volunteers on one laptop, from the first signup to the service report.</p>
      ${search("helpSearch","Search help")}<div id="faq"></div>
      <div class="between">${user?button("settings","Data & settings","link","","settings"):""}${button("docs","Read project guide","link")}</div></div>`,true);
    function list(q="") {
      $("#faq").innerHTML=faqs.filter(pair=>pair.join(" ").toLowerCase().includes(q.toLowerCase().trim()))
        .map(([question,answer])=>`<details><summary>${text(question)}</summary><p>${text(answer)}</p></details>`).join("")||
        "<p>Try searching for signup, roster, match, attendance or reports.</p>";
    }
    list();
    onDialogInput=e=>list(e.target.value);
  }
  function docs() {
    show("Project guide & source",`<div class="stack"><p>The offline app contains its source and a README. Save a clean copy to share without your volunteer records.</p>
      <div class="row">${button("appFile","Download app","btn","","download")}${button("readme","README.txt","outline","","download")}${button("runChecks","Run checks")}</div>
      <div class="readme">${text($("#guide").textContent.trim())}</div></div>`,true);
  }
  function runChecks() {
    const results=checkPlanner(P);
    const passed=results.filter(r=>r.pass).length;
    show("Scheduling checks",`<div class="stack"><div class="info" role="status"><b>${passed} of ${results.length} passed</b>
       <p>These checks use temporary sample records. Your data is unchanged.</p></div>
       ${results.map(r=>`<div class="between">${text(r.label)} ${r.pass?tag("Passed"):tag("Failed","pink")}</div>`).join("")}
       <div>${button("docs","Back to guide","link","","back")}</div></div>`,true);
  }
  function appFile() {
    // Rebuild from static resources only. Never include rendered profiles or rosters.
    const html="<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"+
      "<title>PantryPal</title><style id=\"style\">"+$("#style").textContent+"</style></head><body>"+
      $("#layout").outerHTML+$("#guide").outerHTML+$("#program").outerHTML+"</body></html>";
    download("PantryPal.html",html,"text/html");
  }

  // Signed-out users can open the guide and demos. A fresh session is
  // required for all profile edits and scheduling actions.
  const shared={
    close:closeDialog,help,docs,appFile,runChecks,
    readme:()=>download("README.txt",$("#guide").textContent.trim(),"text/plain")
  };
  const publicActions={
    login:()=>renderAuth(false),signup:()=>renderAuth(true),
    demoManager:()=>tryDemo("manager"),demoVolunteer:()=>tryDemo("volunteer"),
    restore:()=>{if (!data.accounts.length && !locked) archive(true);}
  };
  const common={
    go,settings,profiles:accountMenu,logout:signOut,confirm:()=>onConfirm?.(),
    password:()=>{if (!data.demo) changePassword();},
    otherDemo:()=>{if(data.demo) tryDemo(manager()?"volunteer":"manager");},
    resetDemo:()=>{if(data.demo) confirmChange("Restart demo?","Only the fictional records will reset.","Restart demo",()=>{
      const role=user.role;
      sample=A.demo();
      tryDemo(role);
    });},
    editPerson:id=>{if(A.canEdit(user,person(id)))editPerson(id);}
  };
  const volunteerActions={
    match:matches,detail:details,preferences:()=>editPerson(user.id,"match"),
    join:id=>join(id,user.id),cancelShift:id=>removeSignup(id,user.id),
    save:id=>{
      if (!driveById(id)) return;
      const saved=current().saved.includes(id);
      change(draft=>{
        const p=draft.people.find(x=>x.id===user.id);
        p.saved=saved?p.saved.filter(v=>v!==id):[...p.saved,id];
      },saved?"Removed from saved shifts.":"Saved to My shifts.");
    },
    myTab:id=>{personalTab=id;renderPersonal();},
    clearSearch:()=>{browse={q:"",role:"",when:""};renderBrowse();}
  };
  const managerActions={
    editManager:managerProfile,backup:()=>{if(A.canBackup(data,user))archive(false);},
    newDrive:()=>editDrive(),addAdmin:()=>editPerson(),csv,
    print:()=>{ if (validFilters()) window.print(); else updateReport(); },
    deletePerson:id=>{if(A.canEdit(user,person(id)))deletePerson(id);},
    adminTab:id=>{adminTab=id;adminSearch="";renderAdmin();},
    group:id=>{group=id;renderReports();},
    resetFilters:()=>{filters={from:"",to:"",role:"",id:""};renderReports();}
  };
  const ownedActions={
    roster,recruit,invite:invitation,editDrive,deleteDrive,
    assign:(id,pid)=>{if(A.recruitable(person(pid),user))assign(id,pid);},
    confirmed:(id,pid)=>{if(A.recruitable(person(pid),user))join(id,pid,true);},
    removeSignup:(id,pid)=>{if(P.booking(driveById(id),pid))removeSignup(id,pid,true);}
  };
  function dispatch(action,id,pid) {
    if (Object.hasOwn(shared,action)) return shared[action]();
    if (!user) {
      if (Object.hasOwn(publicActions,action)) publicActions[action]();
      return;
    }
    if (Object.hasOwn(common,action)) return common[action](id);
    if (manager()) {
      if (Object.hasOwn(ownedActions,action) && A.owns(user,driveById(id)))
        return ownedActions[action](id,pid);
      if (Object.hasOwn(managerActions,action)) return managerActions[action](id);
    } else if (Object.hasOwn(volunteerActions,action)) volunteerActions[action](id);
  }
  document.addEventListener("click",event=>{
    const b=event.target.closest("button[data-do]");
    if (!b || b.disabled || busy) return;
    const {do:action,id,person:pid}=b.dataset;
    dispatch(action,id,pid);
    if (["myTab","adminTab","group"].includes(action))
      main.querySelector('button[aria-pressed=true][data-do="'+action+'"]')?.focus({preventScroll:true});
  });
  // Await credential and backup operations before accepting a second click.
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form=event.target;
    const btn=form.querySelector('[type="submit"]');
    if (!btn) return;
    busy=true;
    btn.disabled=true;
    form.setAttribute("aria-busy","true");
    try {
      if (form.id==="authForm") await authenticate(form);
      else if (modal.open) await onSubmit?.(new FormData(form));
    } catch (e) {
      fail(e instanceof TypeError || e instanceof DOMException ?
        "Unable to complete the action. Use a current browser with local storage and Web Crypto enabled." : e.message);
    } finally {
      busy=false;
      btn.disabled=false;
      form.removeAttribute("aria-busy");
    }
  }
  modal.addEventListener("cancel",e=>{if(busy)e.preventDefault();});
  modal.addEventListener("submit",submit);
  modal.addEventListener("input",event=>onDialogInput?.(event));
  main.addEventListener("submit",submit);
  main.addEventListener("change",e=>{
    if(e.target.name==="role" && e.target.form?.id==="authForm") chooseRole(e.target.form);
  });
  main.addEventListener("input",event=>{
    if (!user) return;
    const {id,value}=event.target;
    if (id==="query" || id==="role" || id==="when") {
      browse[id==="query"?"q":id]=value;
      showResults();
    } else if (id==="adminSearch") {
      adminSearch=value;adminRows();
    } else if (event.target.closest("#reportFilters")) {
      filters=Object.fromEntries(new FormData($("#reportFilters")));
      updateReport();
    }
  });
  window.addEventListener("storage",event=>{
    if (!data.demo && (event.key===key || event.key===null)) {
      signOut();
      toast("Records changed in another window. Please sign in again.");
    }
  });
  signOut();
})();
