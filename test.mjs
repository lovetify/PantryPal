/* Run with Node 22+ from a clean download. No network or dependencies. */
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {randomUUID, webcrypto} from "node:crypto";
import assert from "node:assert/strict";
const read = file => readFileSync(new URL(file,import.meta.url),"utf8").trim();
const html = read("PantryPal.html");
const program = html.split('<script id="program">')[1].split("</script>")[0];
for (const name of ["planner.js","accounts.js","art.js","checks.js","app.js","styles.css"]) {
  assert.ok(html.includes(read(name)), "Run node build.mjs to include changes to "+name);
}
new Function(program); // Parse the entire shipped script without executing the browser UI.
const source=[read("planner.js"),read("accounts.js"),read("checks.js")].join("\n");
const {Planner:P,Accounts:A,checkPlanner}=runInNewContext(
  source+"\n;({Planner,Accounts,checkPlanner})",
  {crypto:webcrypto,btoa,atob,TextEncoder,TextDecoder,structuredClone}
);
const results=checkPlanner(P);
for (const test of results) assert.ok(test.pass,test.label);
console.log(results.length+" scheduling checks passed");

const db=A.fresh();
const password=randomUUID();
const form=(name,role)=>({name,role,email:name.toLowerCase()+"@example.org",
  organization:role==="manager"?"Sample Pantry":"",password,confirm:password});
const volunteer=await A.register(db,form("Amal","volunteer"));
const manager=await A.register(db,form("Maya","manager"));
const second=await A.register(db,form("Luis","manager"));
A.validate(db);
assert.equal(db.people.length,1);
assert.notEqual(volunteer.salt,manager.salt);
assert.notEqual(volunteer.verifier,manager.verifier);
assert.ok(!JSON.stringify(db).includes(password));
assert.equal(await A.signIn(db,volunteer.email.toUpperCase(),password),volunteer);
await assert.rejects(A.signIn(db,manager.email,randomUUID()),/password/);
await assert.rejects(A.register(db,{...form("Amal","manager"),email:"AMAL@EXAMPLE.ORG"}),/already/);
await assert.rejects(A.register(db,form("Error","admin")),/Choose/);
await assert.rejects(A.register(db,{...form("New","manager"),organization:"  "}),/nonprofit/);
await assert.rejects(A.register(db,{...form("Neil","volunteer"),confirm:""}),/match/);
assert.ok(A.passwordError("short","short"));
assert.ok(A.pages(volunteer).includes("mine") && !A.pages(volunteer).includes("reports"));
assert.ok(A.pages(manager).includes("organize") && !A.pages(manager).includes("mine"));
assert.equal(A.pages(null).length,0);
const p=db.people[0];
assert.ok(A.canEdit(volunteer,p) && !A.canEdit(manager,p));
assert.ok(!A.canSee(db,manager,p));
p.discoverable=true;
assert.ok(A.recruitable(p,manager));
p.discoverable=false;

const drive={...P.samples().drives[0],owner:manager.id,roster:[],capacity:1};
db.drives.push(drive);
assert.equal(P.signupError(drive,p.id,db.drives),"");
drive.roster.push({personId:p.id,status:"pending"});
A.validate(db);
assert.ok(A.canSee(db,manager,p) && !A.canSee(db,second,p));
assert.ok(A.owns(manager,drive) && !A.owns(second,drive) && !A.owns(volunteer,drive));
assert.equal(P.report(A.managed(db,manager),{}).total.signed,1);
assert.equal(P.report(A.managed(db,second),{}).total.signed,0);
assert.throws(()=>A.validate({...db,drives:[{...drive,owner:volunteer.id}]}));
assert.throws(()=>A.validate({...db,accounts:[...db.accounts,manager]}));
assert.throws(()=>A.validate({...db,people:[]}));
assert.ok(A.canBackup(db,manager) && !A.canBackup(db,second));
const phrase=randomUUID();
await assert.rejects(A.seal(db,volunteer,phrase));
const backup=await A.seal(db,manager,phrase);
assert.ok(!backup.includes(volunteer.email));
await assert.rejects(A.unseal(backup,randomUUID()));
const restored=await A.unseal(backup,phrase);
assert.equal(restored.current,"");
assert.equal(JSON.stringify(restored),JSON.stringify(db));
assert.equal((await A.signIn(restored,manager.email,password)).id,manager.id);
const demo=A.validate(A.demo(),true);
assert.throws(()=>A.validate(demo));
assert.ok(!A.canBackup(demo,demo.accounts[1]));
assert.equal(P.report(A.managed(demo,demo.accounts[1]),{}).total.minutes,1590);
console.log("Account, visibility, role, ownership, backup and demo checks passed.");
