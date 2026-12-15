/* Local account rules and permissions. The signed-in ID lives in memory.
   No cloud accounts, remote API, password recovery service or saved sessions. */
const Accounts = (() => {
  const utf8 = new TextEncoder();
  const emailKey = email => email.trim().toLowerCase();
  const roles = ["volunteer", "manager"];
  const roleName = role => role === "manager" ? "Nonprofit manager" : "Volunteer";
  const isManager = user => user?.role === "manager";
  const emailOK = value => typeof value === "string" && value.length <= 120 &&
    /^[^@\s.]+(?:\.[^@\s.]+)*@[^@\s.]+(?:\.[^@\s.]+)+$/.test(value);
  const nameOK = value => typeof value === "string" && value.length <= 55 &&
    /\p{L}/u.test(value) && value.trim() === value && !/[\x00-\x1f]/.test(value);
  const same = (a,b) => emailKey(a) === emailKey(b);
  const fresh = () => ({...Planner.blank(), schema:2, accounts:[]});
  const firstManager = db => db.accounts.find(isManager);
  const canBackup = (db,user) => !!user && !db.demo && isManager(user) && firstManager(db)?.id === user.id;
  const owns = (user,drive) => isManager(user) && drive?.owner === user.id;
  const managed = (db,user) => ({drives: db.drives.filter(d => owns(user,d))});

  // Walk-in records belong to their manager. Signed-in volunteers choose whether
  // to appear in recruiting lists. A roster still needs contact information.
  const recruitable = (p,user) => isManager(user) && (p.owner ? p.owner===user.id : p.discoverable);
  const canSee = (db,user,p) => isManager(user) && (recruitable(p,user) ||
    db.drives.some(d => owns(user,d) && Planner.booking(d,p.id)));
  const canEdit = (user,p) => !!p && (isManager(user) ? p.owner===user.id :
    user?.role==="volunteer" && user.id===p.id);
  const pages = user => !user ? [] : isManager(user) ? ["organize","reports"] : ["browse","mine"];

  // Store a unique salt and a derived password verifier. Web Crypto performs
  // the expensive derivation asynchronously, keeping the interface responsive.
  const random = size => crypto.getRandomValues(new Uint8Array(size));
  function encode(bytes) {
    const pieces=[];
    for (let i=0; i<bytes.length; i+=8192)
      pieces.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
    return btoa(pieces.join(""));
  }
  const decode = value => Uint8Array.from(atob(value), c=>c.charCodeAt(0));
  async function derive(password,salt) {
    const key = await crypto.subtle.importKey("raw",utf8.encode(password),"PBKDF2",false,["deriveBits"]);
    const spec = {name:"PBKDF2",hash:"SHA-256",iterations:600000,salt};
    return new Uint8Array(await crypto.subtle.deriveBits(spec,key,256));
  }
  async function credentials(password) {
    const salt = random(16);
    return {salt:encode(salt), verifier:encode(await derive(password,salt))};
  }
  function passwordError(password,confirmation) {
    if (typeof password!=="string" || password.trim().length<8 || password.length>128)
      return "Use 8 to 128 characters for your password.";
    if (password!==confirmation) return "The passwords do not match.";
    return "";
  }
  async function verify(account,password) {
    if (!account?.verifier) return false;
    return encode(await derive(password,decode(account.salt)))===account.verifier;
  }
  async function signIn(db,email,password) {
    const account=db.accounts.find(a=>same(a.email,email));
    if (!account || !await verify(account,password)) throw Error("Check your email and password on this device.");
    return account;
  }
  function identityError(db,entry) {
    if (!roles.includes(entry.role)) return "Choose a volunteer or nonprofit manager account.";
    if (!nameOK(entry.name)) return "Enter your full name using at least one letter.";
    if (!emailOK(entry.email)) return "Use an email address like maya@example.org.";
    if (isManager(entry) && !nameOK(entry.organization)) return "Enter a nonprofit name.";
    if ([...db.accounts,...db.people].some(p=>p.id!==entry.id && same(p.email,entry.email)))
      return "That email is already in use. Sign in or ask your manager about an existing record.";
    return "";
  }
  async function register(db,fields) {
    const account={id:crypto.randomUUID(),role:fields.role,name:fields.name.trim(),
      email:emailKey(fields.email),organization:fields.role==="manager"?fields.organization.trim():""};
    const error=identityError(db,account)||passwordError(fields.password,fields.confirm);
    if (error) throw Error(error);
    Object.assign(account,await credentials(fields.password));
    if (!isManager(account)) db.people.push({
      id:account.id,name:account.name,email:account.email,roles:[...Planner.roles],
      days:[0,1,2,3,4,5,6],from:"08:00",to:"18:00",saved:[],discoverable:fields.discoverable==="on"
    });
    db.accounts.push(account);
    return account;
  }
  function demo() {
    const db={...Planner.samples(),schema:2,accounts:[
      {id:"v0",name:"Maya Chen",email:"maya.chen@example.org",role:"volunteer",organization:""},
      {id:"m0",name:"Jamie Lee",email:"jamie.lee@example.org",role:"manager",organization:"Seaside Food Pantry"}
    ],current:""};
    for (const d of db.drives) d.owner="m0";
    for (const p of db.people) {
      if (p.id!=="v0") p.owner="m0";
      p.discoverable=true;
    }
    return db;
  }
  // Validate identity links as well as the scheduling model before committing.
  function validate(db,demoMode=false) {
    const reject=()=>{ throw Error("Account or scheduling data is invalid."); };
    if (db.schema!==2 || db.demo!==demoMode || !Array.isArray(db.accounts)) reject();
    Planner.validate({...db,current:db.people[0]?.id||""});
    const byId=new Map(db.accounts.map(a=>[a.id,a]));
    if (byId.size!==db.accounts.length) reject();
    for (const a of db.accounts) {
      if (typeof a.id!=="string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(a.id) || identityError(db,a)) reject();
      if (!demoMode && (decode(a.salt).length!==16 || decode(a.verifier).length!==32)) reject();
      if (!isManager(a) && !db.people.some(p=>p.id===a.id)) reject();
    }
    for (const p of db.people) {
      const a=byId.get(p.id);
      if (p.owner) {
        if (a || !isManager(byId.get(p.owner))) reject();
      } else if (a?.role!=="volunteer" || a.name!==p.name || a.email!==p.email || typeof p.discoverable!=="boolean") reject();
    }
    for (const d of db.drives) {
      if (!isManager(byId.get(d.owner))) reject();
      for (const r of d.roster) {
        const p=db.people.find(x=>x.id===r.personId);
        if (p.owner && p.owner!==d.owner) reject();
      }
    }
    return db;
  }

  // A separate passphrase protects the portable archive, which includes all
  // local accounts. No session or plaintext sign-in password is exported.
  async function backupKey(passphrase,salt) {
    const raw=await derive(passphrase,salt);
    return crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt","decrypt"]);
  }
  async function seal(db,user,passphrase) {
    if (!canBackup(db,user)) throw Error("Only the first local manager can back up this device.");
    const salt=random(16),iv=random(12);
    const key=await backupKey(passphrase,salt);
    const plain=utf8.encode(JSON.stringify({...db,current:""}));
    const bytes=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,plain);
    return JSON.stringify({format:"PantryPal-2",salt:encode(salt),iv:encode(iv),content:encode(new Uint8Array(bytes))});
  }
  async function unseal(raw,passphrase) {
    const file=JSON.parse(raw);
    if (file.format!=="PantryPal-2") throw Error("Unknown backup.");
    const key=await backupKey(passphrase,decode(file.salt));
    const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:decode(file.iv)},key,decode(file.content));
    return validate(JSON.parse(new TextDecoder().decode(bytes)));
  }
  return {fresh,demo,roleName,isManager,canBackup,owns,managed,recruitable,canSee,canEdit,pages,
    passwordError,identityError,credentials,verify,signIn,register,validate,seal,unseal};
})();
