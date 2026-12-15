/* Repeatable self-checks use isolated sample records. No access to storage. */
function checkPlanner(P) {
  const results=[];
  function test(label,pass) { results.push({label,pass:Boolean(pass)}); }
  const now=new Date(2027,0,5,12), data=P.samples(now);
  const [first,second,third,booked,preferred,full,old]=data.drives;
  const maya=data.people[0], drives=data.drives;
  const upcoming={...first,id:"new",roster:[],title:"Extra shift"};
  const invalid=record=>{try {P.validate(record,now);return false;} catch {return true;}};
  test("Valid sample backup",!invalid(data));
  test("Empty project",!invalid(P.blank()));
  test("Invalid email format",P.personError({...maya,email:"A@B"},data.people));
  test("Duplicate email ignoring case",P.personError({...maya,id:"new",email:maya.email.toUpperCase()},data.people));
  test("Invalid day on calendar",!P.validDate("2027-02-29")&&P.validDate("2028-02-29"));
  test("Earlier end rejected",P.driveError({...first,end:"08:00"},drives,true,now));
  test("Booked capacity protected",P.driveError({...first,capacity:2},drives,true,now));
  test("Whole spots only",P.driveError({...first,capacity:12.5},drives,true,now));
  test("Open spot available",!P.signupError(first,maya.id,drives,now));
  test("Duplicate signup blocked",P.signupError(booked,maya.id,drives,now));
  test("Full shift blocked",P.signupError(full,maya.id,drives,now));
  test("Past signup blocked",P.signupError(old,maya.id,drives,now));
  test("Overlapping shift blocked",P.signupError({...upcoming,date:booked.date,start:"14:00",end:"16:00"},maya.id,drives,now));
  test("Back-to-back shifts allowed",!P.signupError({...upcoming,date:booked.date,start:"14:00",end:"15:00"},maya.id,drives,now));
  test("Edit cannot double-book",P.driveError({...booked,date:first.date,start:"09:30",end:"10:30"},drives,true,now));
  const list=P.rankedMatches(drives,[maya],drives,now).map(m=>m.drive.id);
  test("Preferred role then staffing need",list.join(",")===[preferred,first,third,second].map(d=>d.id).join(","));
  test("Availability includes the full shift",!P.rankedMatches([first],[{...maya,to:"10:30"}],drives,now).length);
  test("Organizer matches skip existing volunteers",P.rankedMatches([first],data.people,drives,now).every(m=>!P.booking(first,m.person.id)));
  const {total,people}=P.report(data,{},now);
  test("Total confirmed hours",total.minutes===1590&&people.reduce((s,p)=>s+p.minutes,0)===1590);
  test("Open spots exclude past drives",total.open===23);
  test("Confirmed attendance",total.present===12&&total.absent===2);
  test("Future bookings earn zero hours",P.report(data,{from:P.offset(0,now)},now).total.minutes===0);
  test("Date and role filter",P.report(data,{from:old.date,to:old.date,role:"Sorting"},now).total.minutes===750);
  test("Duplicate or unknown roster IDs rejected",invalid({...data,drives:[{...first,roster:[...first.roster,first.roster[0]]}]})
    && invalid({...data,drives:[{...first,roster:[{personId:"missing",status:"pending"}]}]}));
  test("No future attendance in backups",invalid({...data,drives:[{...first,roster:[{personId:maya.id,status:"present"}]}]}));
  test("Unmarked shifts earn zero hours",P.report({drives:[{...old,roster:[{personId:maya.id,status:"pending"}]}]}, {},now).total.minutes===0);
  return results;
}
