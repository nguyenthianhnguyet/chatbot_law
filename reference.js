/* Bounded conversation replay: user references only, no cross-conversation state. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./lang'):root.LAW_LANG);if(typeof module==='object'&&module.exports)module.exports=api;else root.LAW_REF=api;})(globalThis,function(lang){
'use strict';
const documents=new Set(['36/2005/QH11','113/VBHN-VPQH']);
const docPattern=()=>/\b(?:\d{1,4}[\/_]\d{4}[\/_][A-ZĐ0-9-]{2,25}|\d{1,4}[\/_]VBHN[-_ ]VPQH)\b/giu;
const datePattern=()=>/\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})\b/g;
function parse(raw){
 const f=lang.fold(raw),docs=[...raw.matchAll(docPattern())].map(m=>m[0].toUpperCase().replaceAll('_','/').replace(/VBHN[ /]VPQH/,'VBHN-VPQH'));
 const articles=[...f.matchAll(/\bdieu\s+(\d+[a-z]?)\b/g)].map(m=>m[1]);
 const clauses=[...f.matchAll(/\bkhoan\s+(\d+[a-z]?)\b/g)].map(m=>m[1]);
 const points=[...raw.matchAll(/(?<![\p{L}\p{N}])(?:điểm|diem)\s+([a-zđ])(?=\s|[).,;:!?]|$)/giu)].map(m=>m[1].toLowerCase());
 const days=[...raw.matchAll(datePattern())].map(m=>m[0]);
 return {document:docs[0]||null,article:articles[0]||null,clause:clauses[0]||null,point:points[0]||null,date:days[0]||null,ambiguous:docs.length>1||articles.length>1||clauses.length>1||points.length>1||/\b(?:dieu|khoan)\s+\d+[a-z]?\s+(?:va|den|toi|hoac)\s+\d+\b/.test(f)||/\bdiem\s+[a-z]\s+(?:va|den|toi|hoac)\s+[a-z]\b/.test(f),usedContext:false};
}
// Only short, recognizably referential utterances may inherit a document.
// Unrelated conversation, mixed topics, or ambiguous references clear the anchor.
function isReference(raw,r){
 if(raw.length>300||r.ambiguous||!(r.document||r.article||r.clause||r.point))return false;
 const remaining=lang.fold(raw.replace(docPattern(),' ').replace(datePattern(),' '))
 .replace(/\b(?:dieu|khoan)\s+\d+[a-z]?\b/g,' ')
 .replace(/\bdiem\s+[a-z]\b/g,' ')
 .replace(/\b(?:con|vay|the|thi|sao|nao|gi|cua|theo|van|ban|ma|luat|thuong|mai|tra|cuu|xem|cho|toi|biet|ve|noi|dung|quy|dinh|ngay|vao|tai|thoi|diem|hieu|luc|ap|dung|hien|hanh|moi|nhat|xin|hay|la)\b/g,' ')
 .replace(/^[\s/-]+|[\s/-]+$/g,'');
 return !remaining;
}
function inherit(r,anchor){
 if(!anchor||r.ambiguous||!(r.article||r.clause||r.point)||r.document&&(r.document!==anchor.document||r.article))return r;
 const next={...r,document:anchor.document,usedContext:true,date:r.date||anchor.date};
 // Changing the article cannot carry a clause or point from the old article.
 if(!r.article){
  next.article=anchor.article;
  if(!r.clause&&r.point)next.clause=anchor.clause;
 }
 return next;
}
function resolve(raw,history=[]){
 const current=parse(raw);
 if(!isReference(raw,current)||current.document&&(current.article||!(current.clause||current.point)))return current;
 let anchor=null;
 // At most 48 messages; one user's history, in chronological order.
 for(const m of (Array.isArray(history)?history:[]).slice(-48)){
  if(m?.role!=='user'||typeof m.content!=='string')continue;
  const r=parse(m.content);
  if(!isReference(m.content,r)){anchor=null;continue;}
  const next=inherit(r,anchor);
  anchor=documents.has(next.document)&&!next.ambiguous&&!(next.point&&!next.clause)&&!(next.clause&&!next.article)?next:null;
 }
 return inherit(current,anchor);
}
function label(r){
 return (r.article?'Điều '+r.article:'Văn bản')+(r.clause?', khoản '+r.clause:'')+(r.point?', điểm '+r.point:'')+(r.document?' — '+r.document:'');
}
function intent(raw){
 const f=lang.fold(raw);
 if(/^(?:(?:xin )?chao(?: ban| chatbot)?|hello|hi|cam on(?: ban)?|tam biet|ban la ai|ban ten gi)$/.test(f))return 'general_conversation';
 if(/^(?:(?:huong dan|cach) (?:su dung|dung)(?: chatbot| chat box law)?|ban co the lam gi|chatbot co chuc nang gi|gioi thieu chatbot)$/.test(f))return 'system_help';
 return 'legal_research';
}
return {parse,resolve,intent,label,documents};
});
