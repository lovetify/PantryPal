/* PantryPal scheduling rules. All dates and times use the laptop's local
   calendar. Functions accept a reference time so tests can use fixed dates. */
const Planner = (() => {
  const roles=["Packing","Collecting","Sorting","Distribution"];
  const days=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const pad=n=>String(n).padStart(2,"0");
  const dateKey=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join("-");
  const at=(date,time="12:00")=>new Date(date+"T"+time+":00");
  function offset(count,base=new Date()) {
    const date=new Date(base);
    date.setDate(date.getDate()+count);
    return dateKey(date);
  }
  const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
  const duration=d=>minutes(d.end)-minutes(d.start);
  const byTime=(a,b)=>(a.date+a.start).localeCompare(b.date+b.start)||a.title.localeCompare(b.title);
  const started=(d,now=new Date())=>at(d.date,d.start)<=now;
  const ended=(d,now=new Date())=>at(d.date,d.end)<=now;
  // Endpoints may touch, allowing consecutive shifts on the same day.
  const overlaps=(a,b)=>a.date===b.date && a.start<b.end && b.start<a.end;
  const booking=(d,id)=>d.roster.find(r=>r.personId===id);
  const spots=d=>d.capacity-d.roster.length;
  const validTime=t=>typeof t==="string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const validDate=v=>typeof v==="string" && /^\d{4}-\d\d-\d\d$/.test(v) && v.slice(0,4)>="1900" && dateKey(at(v))===v;
  const validText=(v,max,min=1)=>typeof v==="string" && v===v.trim() && v.length>=min && v.length<=max && !/[\x00-\x1f]/.test(v);
  const validId=id=>typeof id==="string" && /^[a-zA-Z0-9_-]{1,80}$/.test(id);
  const unique=items=>new Set(items).size===items.length;

  function personError(p,people) {
    if (!validText(p.name,55) || !/\p{L}/u.test(p.name)) return "Enter a name with at least one letter.";
    if (!validText(p.email,120) || !/^[^@\s.]+(?:\.[^@\s.]+)*@[^@\s.]+(?:\.[^@\s.]+)+$/.test(p.email))
      return "Use an email address like maya@example.org.";
    if (people.some(x=>x.id!==p.id && x.email.toLowerCase()===p.email.toLowerCase()))
      return "This email belongs to an existing volunteer. Use their profile instead.";
    if (!Array.isArray(p.days)||!p.days.length||!unique(p.days)||p.days.some(day=>!Number.isInteger(day)||day<0||day>6))
      return "Choose at least one available day.";
    if (!validTime(p.from)||!validTime(p.to)||p.to<=p.from) return "Availability must end after it begins on the same day.";
    if (!Array.isArray(p.roles)||!p.roles.length||!unique(p.roles)||p.roles.some(r=>!roles.includes(r)))
      return "Choose at least one role.";
    return "";
  }
  function driveError(d,drives,editing=true,now=new Date()) {
    if (!validText(d.title,60,2)||!validText(d.place,85,2)) return "Enter a name and location with at least two characters each.";
    if (!validText(d.notes,300,0)) return "Use up to 300 characters for instructions.";
    if (!roles.includes(d.role)) return "Choose a volunteer role.";
    if (!validDate(d.date)||!validTime(d.start)||!validTime(d.end)) return "Enter a valid date and times.";
    if (d.end<=d.start) return "End time must be after start time on the same day.";
    const localTime=t=>at(d.date,t).getHours()*60+at(d.date,t).getMinutes();
    if ([d.start,d.end].some(t=>localTime(t)!==minutes(t))) return "Choose a time outside the clock change.";
    if (editing && started(d,now)) return "Choose a future start time.";
    if (!Number.isInteger(d.capacity)||d.capacity<1||d.capacity>500) return "Enter a whole number between 1 and 500.";
    if (spots(d)<0) return "Capacity cannot be lower than the current signup count.";
    for (const other of drives) {
      if (other.id===d.id||!overlaps(d,other)) continue;
      if (other.title.toLowerCase()===d.title.toLowerCase()&&other.place.toLowerCase()===d.place.toLowerCase()&&other.role===d.role)
        return "A matching drive already runs at this place and time.";
      if (d.roster.some(r=>booking(other,r.personId))) return "A volunteer on this roster has a conflict with "+other.title+".";
    }
    return "";
  }
  function signupError(d,id,drives,now=new Date()) {
    if (started(d,now)) return "Signups close when the shift starts.";
    if (booking(d,id)) return "Already on this roster.";
    if (spots(d)<=0) return "This shift is full.";
    const conflict=drives.find(x=>overlaps(d,x)&&booking(x,id));
    return conflict?"Schedule conflict with "+conflict.title+".":"";
  }
  // A two-point preference bonus outweighs any staffing fraction (0 to 1).
  // This one function ranks either drives for a person or people for a drive.
  function rankedMatches(drives,people,allDrives,now=new Date()) {
    const matches=[];
    for (const drive of drives) for (const person of people) {
      if (signupError(drive,person.id,allDrives,now)) continue;
      if (!person.days.includes(at(drive.date).getDay())||person.from>drive.start||person.to<drive.end) continue;
      const favorite=person.roles.includes(drive.role);
      matches.push({drive,person,favorite,score:(favorite?2:0)+spots(drive)/drive.capacity});
    }
    return matches.sort((a,b)=>b.score-a.score||byTime(a.drive,b.drive)||a.person.name.localeCompare(b.person.name));
  }

  // Aggregate exact minutes only for attended shifts. Preserve a separate
  // unmarked count and use a Map to count each participating volunteer once.
  function report(data,filters,now=new Date()) {
    const drives=data.drives.filter(d=>(!filters.from||d.date>=filters.from)&&(!filters.to||d.date<=filters.to)
      &&(!filters.role||d.role===filters.role)&&(!filters.id||d.id===filters.id)).sort(byTime);
    const people=new Map();
    const total={capacity:0,signed:0,open:0,present:0,absent:0,pending:0,minutes:0};
    const rows=drives.map(drive=>{
      const row={drive,signed:drive.roster.length,present:0,absent:0,pending:0,minutes:0,
        open:started(drive,now)?0:spots(drive),capacity:drive.capacity};
      for (const entry of drive.roster) {
        const id=entry.personId;
        if (!people.has(id)) people.set(id,{id,signed:0,present:0,absent:0,pending:0,minutes:0});
        const person=people.get(id);
        person.signed++;
        if (!ended(drive,now)) continue;
        row[entry.status]++;
        person[entry.status]++;
        if (entry.status==="present") {
          row.minutes+=duration(drive);
          person.minutes+=duration(drive);
        }
      }
      for (const k of Object.keys(total)) total[k]+=row[k];
      return row;
    });
    return {rows,people:[...people.values()],total};
  }
  // Validate both saved sessions and incoming backup files before any mutation.
  function validate(data,now=new Date()) {
    const invalid=()=>{throw Error("Invalid PantryPal backup.");};
    if (!data||data.version!==1||typeof data.demo!=="boolean"||!Array.isArray(data.people)||!Array.isArray(data.drives)) invalid();
    const ids=data.people.map(p=>p.id), driveIds=data.drives.map(d=>d.id);
    if (![...ids,...driveIds].every(validId)||!unique(ids)||!unique(driveIds)
      ||(ids.length?!ids.includes(data.current):data.current!=="")) invalid();
    for (const p of data.people) {
      if (personError(p,data.people)||!Array.isArray(p.saved)||!unique(p.saved)||p.saved.some(id=>!driveIds.includes(id))) invalid();
    }
    for (const d of data.drives) {
      if (!Array.isArray(d.roster)||!unique(d.roster.map(r=>r.personId))) invalid();
      for (const r of d.roster) {
        if (!ids.includes(r.personId)||!["present","absent","pending"].includes(r.status)
          ||(r.status!=="pending"&&!ended(d,now))) invalid();
      }
    }
    for (const d of data.drives) if (driveError(d,data.drives,false,now)) invalid();
    return data;
  }
  const blank=()=>({version:1,demo:false,current:"",people:[],drives:[]});
  function samples(base=new Date()) {
    const names=["Maya Chen","Eli Brooks","Noah Wilson","Ava Flores","Sofia Reyes","Amir Malik",
      "Ivy Ross","Owen Park","Lucas Dean","Grace Bell","Sam Ellis","June Rivera"];
    const people=names.map((name,i)=>({
      id:"v"+i,name,email:name.toLowerCase().replace(" ",".")+"@example.org",
      roles:i?[roles[i%4],roles[(i+1)%4]]:["Packing","Sorting"],
      days:i%3||!i?[0,1,2,3,4,5,6]:[0,5,6],from:"07:00",to:i%2?"14:00":"20:00",saved:[]
    }));
    function shift(id,title,place,day,start,end,role,capacity,roster,notes) {
      return {id,title,place,date:offset(day,base),start,end,role,capacity,notes,
        roster:roster.map((index,i)=>({personId:"v"+index,status:day>0?"pending":(i===3?"absent":"present")}))};
    }
    const drives=[
      shift("d1","Pantry Pack Day","Venice Community Center",2,"09:00","11:00","Packing",10,[1,2,3,4,5,6,7],
        "Meet at the side entrance. Pair up to pack groceries into family bags and check each bag against the list."),
      shift("d2","Canned Food Drive","Venice High School",4,"13:00","16:00","Collecting",12,[2,3,4,5,6],
        "Check in at the gym lobby. Greet donors, collect canned food and count donations by type."),
      shift("d3","Fresh Produce Sort","Seaside Food Pantry",5,"10:00","12:00","Sorting",8,[1,3,4,5,9,11],
        "Meet in the sorting room to group fresh fruit and vegetables by type and fill produce boxes."),
      shift("d4","Family Food Pickup","Laurel Community Hall",7,"15:00","17:00","Distribution",8,[0,1,4,7,10],
        "Meet by the front desk. Help families collect packed grocery bags and restock the pickup tables."),
      shift("d5","Breakfast Bag Brigade","Venice Community Center",9,"08:00","10:30","Packing",12,[5,6,7,11],
        "Fill take-home breakfast bags with cereal, oats and shelf-stable milk. Supplies provided."),
      shift("d6","Neighborhood Drop-Off","Bayview Library",12,"11:00","13:30","Collecting",6,[2,3,4,5,10,11],
        "Receive donations in the courtyard and record the number of bags collected."),
      shift("d7","School Pantry Restock","Venice High School",-3,"09:00","11:30","Sorting",8,[0,3,6,7,8,9],"Sort pantry items by category."),
      shift("d8","Family Meal Kits","Seaside Food Pantry",-10,"14:00","16:00","Packing",10,[0,1,2,4,5,6,7,8],"Assemble meal kits for local families.")
    ];
    return {version:1,demo:true,current:"v0",people,drives};
  }
  return {roles,days,at,offset,byTime,validDate,started,ended,duration,booking,spots,personError,
    driveError,signupError,rankedMatches,report,validate,blank,samples};
})();
