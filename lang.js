/* LANG: deterministic lexical mapping, exact user evidence, no DATA writes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LAW_LANG=api;})(globalThis,function(){
'use strict';
const fold=s=>String(s).normalize('NFD').toLowerCase().replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/[^a-z0-9\s/-]/g,' ').replace(/\s+/g,' ').trim();
const patterns=Object.freeze({
 payment:/\b(?:cham tra tien|cham thanh toan|tre han thanh toan|qua han thanh toan|khong thanh toan|chua thanh toan|chua tra tien|nghia vu thanh toan|han thanh toan|thanh toan tien hang|no tien hang)\b/,
 sale:/\b(?:hop dong mua ban|mua ban hang hoa|ben mua|ben ban|don hang|giao hang|nhan hang|tien hang)\b/,
 business:/\b(?:doanh nghiep|cong ty|thuong mai|kinh doanh|hop dong mua ban)\b/,
 trade:/\b(?:ngoai thuong|xuat nhap khau|xuat khau|nhap khau|mua ban quoc te|hang hoa quoc te|incoterms|hai quan|thuong mai quoc te)\b/,
 delivery:/\b(?:nhan hang|giao hang|chung tu giao nhan|bien ban giao nhan|van don)\b/
});
const dateRe='(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2}/\\d{4})';
function parseDate(raw){
 const p=raw.includes('/')?raw.split('/').reverse():raw.split('-');if(p.length!==3)return null;
 const [y,m,d]=p.map(Number);if(y<1900||y>2100||m<1||m>12||d<1||d>31)return null;
 const t=new Date(Date.UTC(y,m-1,d));if(t.getUTCFullYear()!==y||t.getUTCMonth()!==m-1||t.getUTCDate()!==d)return null;
 return t.toISOString().slice(0,10);
}
function dates(raw){
 const result=[];
 for(const [id,rx,label] of [['due_date',/(?:hạn thanh toán|han thanh toan|ngày đến hạn|ngay den han|đến hạn|den han|hạn trả tiền|han tra tien)\s*(?:là|la|vào|vao|ngày|ngay|:)*/iu,'Ngày đến hạn được nêu'],['payment_date',/(?:ngày thanh toán thực tế|ngay thanh toan thuc te|ngày trả tiền thực tế|ngay tra tien thuc te|đã thanh toán|da thanh toan|đã trả tiền|da tra tien|thanh toán thực tế|thanh toan thuc te|trả tiền thực tế|tra tien thuc te|thực trả|thuc tra)\s*(?:là|la|vào|vao|ngày|ngay|:)*/iu,'Ngày thanh toán thực tế được nêu']]){
  const matches=[...raw.matchAll(new RegExp(rx.source+'\\s*('+dateRe+')','giu'))];
  if(!matches.length)continue;
  const vals=matches.map(m=>parseDate(m[1]));
  const uncertain=matches.some(m=>{const before=raw.slice(Math.max(0,m.index-60),m.index).split(/[.!?;\n]/).at(-1);return /\b(?:neu|gia su|gia dinh|chua ro|khong ro|khong biet|chua biet|chua|khong)\b/.test(fold(before));});
  const status=uncertain?'conditional':vals.some(x=>!x)||new Set(vals).size!==1?'uncertain':'affirmed';
  result.push({id,label,evidence:matches[0][0],status,value:status==='affirmed'?vals[0]:null,source:'user'});
 }
 return result;
}
function economicFacts(raw){
 const out=dates(raw);
 for(const m of raw.matchAll(/[^,;.!?\n]+/gu)){
  const value=fold(m[0]),evidence=m[0].trim();if(!evidence||evidence.length>180)continue;
  if(/\b(?:da nhan hang|da giao hang|chua nhan hang|chua giao hang|khong nhan hang|khong giao hang)\b/.test(value)){
   const status=/\b(?:neu|gia su|gia dinh|chua ro|khong ro)\b/.test(value)?'conditional':/\b(?:chua|khong) (?:nhan|giao) hang\b/.test(value)?'negated':'affirmed';
   out.push({id:'delivery',label:'Tình trạng giao nhận được nêu',evidence,status,source:'user'});
  }
  if(/\b(?:cham tra tien|cham thanh toan|chua thanh toan|chua tra tien|khong thanh toan|khong tra tien)\b/.test(value)){
   const status=/\b(?:neu|gia su|gia dinh|chua ro|khong ro)\b/.test(value)?'conditional':/\b(?:chua|khong) (?:thanh toan|tra tien)\b/.test(value)?'negated':'affirmed';
   out.push({id:'payment_state',label:'Tình trạng thanh toán được nêu',evidence,status,source:'user'});
  }
 }
 return out.slice(0,8);
}
return {fold,patterns,parseDate,dates,economicFacts};
});
