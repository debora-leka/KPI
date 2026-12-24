// Backend Google Apps Script. Database = Google Sheet (share HANYA ke HR).
const CLIENT_ID = 'ISI_CLIENT_ID.apps.googleusercontent.com';
const H = {
 Karyawan:['uid','nama','posisi','email','role'],
 Target:['id','periode','uid','kode','indikator','tipe','arah','target','bobot','oleh'],
 Pekerjaan:['id','uid','mulai','selesai','jobdesc','hasil','waktu'],
 Output:['id','uid','tanggal','kode','realisasi','total','evidence','catatan','waktu'],
 Review:['id','periode','uid','status','komentar','oleh','waktu']};

function setup(){
 const ss=SpreadsheetApp.getActive();
 Object.keys(H).forEach(n=>{const s=ss.getSheetByName(n)||ss.insertSheet(n);
  s.getRange(1,1,s.getMaxRows(),H[n].length).setNumberFormat('@');
  s.getRange(1,1,1,H[n].length).setValues([H[n]]).setFontWeight('bold');});
 const k=ss.getSheetByName('Karyawan');
 if(k.getLastRow()<2){const r=[['cs','CS Input Order Jubelio','karyawan'],['smc','Social Media Coordinator','karyawan'],['gd','Graphic Designer','karyawan'],['pd1','Product Designer 1','karyawan'],['pd2','Product Designer 2','karyawan'],['prd','Production & Restock','karyawan'],['qc','Quality Control','karyawan'],['tarissa','Tarissa (Atasan)','atasan'],['debora','Debora (HR)','hr']].map(x=>[x[0],x[1],x[1],'',x[2]]);
  k.getRange(2,1,r.length,5).setValues(r);}
}
function read(n){const v=SpreadsheetApp.getActive().getSheetByName(n).getDataRange().getDisplayValues();
 return v.slice(1).map(r=>Object.fromEntries(H[n].map((h,i)=>[h,r[i]])));}
function save(n,o){const s=SpreadsheetApp.getActive().getSheetByName(n);
 const i=read(n).findIndex(x=>x.id===o.id), row=i<0?s.getLastRow()+1:i+2;
 s.getRange(row,1,1,H[n].length).setNumberFormat('@').setValues([H[n].map(h=>String(o[h]??'').replace(/^([=+\-@])/,"'$1"))]);}

function login(token){
 const res=UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token='+encodeURIComponent(token),{muteHttpExceptions:true});
 const t=JSON.parse(res.getContentText());
 if(res.getResponseCode()!==200||t.aud!==CLIENT_ID||String(t.email_verified)!=='true') throw Error('Sesi tidak valid, silakan login ulang');
 const u=read('Karyawan').find(x=>x.email.trim().toLowerCase()===t.email.toLowerCase());
 if(!u) throw Error('Email belum terdaftar di tab Karyawan');
 return u;
}
function doPost(e){
 const lock=LockService.getScriptLock();
 try{
  const q=JSON.parse(e.postData.contents), me=login(q.token), p=q.data||{};
  const boss=['atasan','bod','hr'].includes(me.role), need=c=>{if(!c)throw Error('Tidak punya akses');};
  lock.waitLock(20000);
  const now=new Date().toISOString(), id=Utilities.getUuid();
  if(q.action==='kerja'){need(p.mulai&&p.jobdesc&&(!p.selesai||p.selesai>=p.mulai)); save('Pekerjaan',{...p,id,uid:me.uid,waktu:now});}
  if(q.action==='output'){need(p.tanggal&&p.kode&&Number(p.realisasi)>=0&&(!p.evidence||/^https:\/\//.test(p.evidence))); save('Output',{...p,id,uid:me.uid,waktu:now});}
  if(q.action==='target'){need(boss&&(p.uid!==me.uid||me.role!=='atasan'));
   const old=read('Target').find(x=>x.uid===p.uid&&x.periode===p.periode&&x.kode===p.kode);
   save('Target',{...p,id:old?old.id:id,oleh:me.nama});}
  if(q.action==='review'){need(me.role==='atasan'&&p.uid!==me.uid);
   save('Review',{...p,id:p.periode+'|'+p.uid,oleh:me.nama,waktu:now});}
  if(q.action==='remind'){need(me.role==='hr');
   const done=read('Output').filter(o=>o.tanggal.startsWith(p.periode)).map(o=>o.uid);
   read('Karyawan').filter(u=>u.role==='karyawan'&&u.email&&!done.includes(u.uid)&&(!p.uid||p.uid===u.uid))
    .forEach(u=>MailApp.sendEmail(u.email,'Pengingat update KPI '+p.periode,'Halo '+u.nama+',\n\nOutput KPI periode '+p.periode+' belum terisi. Mohon segera diupdate di dashboard KPI.\n\nTerima kasih,\nHR'));}
  // Filter di server: karyawan hanya menerima datanya sendiri
  const mine=a=>boss?a:a.filter(x=>x.uid===me.uid);
  return out({me,users:mine(read('Karyawan')),target:mine(read('Target')),kerja:mine(read('Pekerjaan')),output:mine(read('Output')),review:mine(read('Review'))});
 }catch(err){return out({error:err.message});}
 finally{lock.releaseLock();}
}
function out(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);}
