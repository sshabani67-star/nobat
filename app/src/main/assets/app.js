'use strict';
const key='nobat-v1', main=document.querySelector('#main'), status=document.querySelector('#status');
const fa=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{dateStyle:'long'});
const yearFmt=new Intl.DateTimeFormat('en-u-ca-persian-nu-latn',{year:'numeric'});
const num=new Intl.NumberFormat('fa-IR',{useGrouping:false});
let data={groups:[],weeks:{}}, page='home', selectedYear, storageOK=true;
try { const raw=localStorage.getItem(key); if(raw) data=JSON.parse(raw); }
catch {storageOK=false; status.textContent='خواندن اطلاعات ممکن نبود. برای جلوگیری از بازنویسی، ذخیره غیرفعال است.';}
function save(next){if(!storageOK)return false;try {localStorage.setItem(key,JSON.stringify(next));data=next;status.textContent='ذخیره شد.';return true;}catch{status.textContent='ذخیره نشد. فضای ذخیره‌سازی را بررسی کنید.';return false;}}
function el(tag,text,parent,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;if(parent)parent.append(n);return n;}
function btn(text,parent,fn,cls){const b=el('button',text,parent,cls);b.type='button';b.onclick=fn;return b;}
function shift(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x;}
function saturday(d){return shift(d,-((d.getDay()+1)%7));}
function dayKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function year(d){return Number(yearFmt.formatToParts(d).find(x=>x.type==='year').value);}
function firstDay(y){let d=new Date(y+621,2,17,12);while(year(d)<y)d=shift(d,1);return d;}
function range(d){return `${fa.format(d)} تا ${fa.format(shift(d,6))}`;}
function navigate(p){page=p;status.textContent=storageOK?'':status.textContent;render();window.scrollTo(0,0);}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>navigate(b.dataset.view);
function render(){
 main.replaceChildren();for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-current',String(b.dataset.view===page));
 if(page==='home'){let d=saturday(new Date());weekCard(d,'این هفته',true);weekCard(shift(d,7),'هفته بعد',true);}
 if(page==='year'){
  selectedYear??=year(new Date());const controls=el('div',null,main,'row');
  btn('سال قبل',controls,()=>{selectedYear--;render()});el('h2','سال '+num.format(selectedYear),controls);
  btn('سال بعد',controls,()=>{selectedYear++;render()});btn('سال جاری',controls,()=>{selectedYear=year(new Date());render()});
  el('p','هفته‌های مرزی که با دو سال هم‌پوشانی دارند، در هر دو سال نمایش داده می‌شوند و فقط یک برنامه دارند.',main,'muted');
  const end=firstDay(selectedYear+1);for(let d=saturday(firstDay(selectedYear));d<end;d=shift(d,7))weekCard(d,null,false);
 }
 if(page==='groups'){
  el('h2','گروه‌ها و اعضا',main);btn('افزودن گروه',main,()=>groupForm(),'primary');
  if(!data.groups.length)el('p','هنوز گروهی ثبت نکرده‌اید.',main,'muted');
  for(const g of data.groups){const c=el('section',null,main,'card');el('h3',g.name,c);el('p',g.members.length?g.members.join('، '):'عضوی ثبت نشده',c);const r=el('div',null,c,'row');btn('ویرایش',r,()=>groupForm(g));btn('حذف گروه',r,()=>{if(confirm('گروه حذف شود؟ برنامه‌هایی که قبلاً ثبت شده‌اند تغییری نمی‌کنند.')&&save({...data,groups:data.groups.filter(x=>x.id!==g.id)}))render();},'danger');}
 }
}
function weekCard(d,title,full){const w=data.weeks[dayKey(d)];const c=el('section',null,main,'card');el('h2',title||range(d),c);if(title)el('p',range(d),c,'muted');
 if(!w?.slots.length)el('p','هنوز گروهی تعیین نشده.',c,'muted');
 for(const s of w?.slots||[]){const box=el('div',null,c,'slot');el('h3',`${s.name} · ${num.format(s.people.length)} نفر`,box);if(full)el('p',s.people.length?s.people.join('، '):'کسی انتخاب نشده.',box);}
 if(full&&w?.note)el('p',w.note,c,'note');btn('ویرایش هفته',c,()=>weekForm(d));
}
function field(parent,label,tag){const l=el('label',label,parent);return el(tag,null,l);}
function actions(parent,onSave){const r=el('div',null,parent,'row');const b=el('button','ذخیره',r,'primary');b.type='submit';btn('انصراف',r,render);parent.onsubmit=e=>{e.preventDefault();onSave();};}
function groupForm(g){main.replaceChildren();window.scrollTo(0,0);el('h2',g?'ویرایش گروه':'گروه جدید',main);const f=el('form',null,main,'card');
 const name=field(f,'نام گروه','input');name.required=true;name.value=g?.name||'';
 const members=field(f,'نام اعضا (هر نفر در یک خط)','textarea');members.rows=6;members.value=g?.members.join('\n')||'';
 el('p','ویرایش گروه، برنامه هفته‌هایی را که قبلاً ذخیره شده‌اند تغییر نمی‌دهد.',f,'muted');
 actions(f,()=>{const value=name.value.trim();if(!value){status.textContent='نام گروه را وارد کنید.';return;}if(data.groups.some(x=>x.id!==g?.id&&x.name===value)){status.textContent='گروهی با این نام وجود دارد.';return;}
 const next={id:g?.id||`${Date.now()}-${Math.random()}`,name:value,members:[...new Set(members.value.split('\n').map(x=>x.trim()).filter(Boolean))]};
 if(save({...data,groups:g?data.groups.map(x=>x.id===g.id?next:x):[...data.groups,next]}))render();});
}
function weekForm(d){main.replaceChildren();window.scrollTo(0,0);el('h2','ویرایش هفته',main);el('p',range(d),main);const k=dayKey(d),w=data.weeks[k];
 const f=el('form',null,main,'card');if(!data.groups.length)el('p','برای افزودن گروه جدید به برنامه، ابتدا آن را در بخش «گروه‌ها» ثبت کنید.',f,'muted');
 const controls=[0,1].map(i=>{const old=w?.slots[i], box=el('fieldset',null,f);el('legend',i?'گروه دوم':'گروه اول',box);
 const sel=field(box,'انتخاب گروه','select');const none=el('option','بدون گروه',sel);none.value='';
 if(old){const opt=el('option',old.name+' (فهرست ذخیره‌شده)',sel);opt.value='saved';}
 for(const g of data.groups){const opt=el('option',g.name,sel);opt.value=g.id;}
 sel.value=old?'saved':'';
 const list=el('div',null,box);let current,checks;
 const update=()=>{list.replaceChildren();const g=data.groups.find(g=>g.id===sel.value);current=sel.value==='saved'?old:g;checks=[];if(!current)return;
 const available=sel.value==='saved'?[...new Set([...old.people,...(old.roster||[])])]:g.members;
 const picked=sel.value==='saved'?old.people:available;
 const count=el('p',null,list,'muted');const refresh=()=>count.textContent=`${num.format(checks.filter(c=>c.checked).length)} نفر انتخاب شده`;
 for(const name of available){const label=el('label',null,list,'person');const cb=el('input',null,label);cb.type='checkbox';cb.value=name;cb.checked=picked.includes(name);cb.onchange=refresh;checks.push(cb);label.append(document.createTextNode(name));}refresh();
 };sel.onchange=update;update();
 return ()=>current&&({id:current.id,name:current.name,roster:checks.map(c=>c.value),people:checks.filter(c=>c.checked).map(c=>c.value)});
 });
 const note=field(f,'یادداشت هماهنگی','textarea');note.rows=3;note.value=w?.note||'';
 actions(f,()=>{const slots=controls.map(get=>get()).filter(Boolean);if(slots.length===2&&slots[0].id===slots[1].id){status.textContent='دو گروه باید متفاوت باشند.';return;}
 const weeks={...data.weeks};if(slots.length||note.value.trim())weeks[k]={slots,note:note.value.trim()};else delete weeks[k];if(save({...data,weeks}))render();});
}
render();
