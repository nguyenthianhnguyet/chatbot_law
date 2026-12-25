"use strict";
(function(){
function fold(text){return String(text).normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim().normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d");}
function isValidDate(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+"T00:00:00.000Z");return !isNaN(+d)&&d.toISOString().slice(0,10)===s;}
const stop=new Set('toi ban cho hoi xin hay gi la ve theo cua va co khong neu thi se khi voi duoc nhu the nao mot nhung cac quy dinh phap luat dieu khoan diem tim hieu them'.split(' '));
const words=s=>fold(s).split(' ').filter(x=>x.length>1&&!stop.has(x));
const uniq=a=>[...new Set(a)];
const has=(s,p)=>(' '+s+' ').includes(' '+p+' ');
function temporal(q,r){
 return !!r.date||r.inheritedTemporal||/\b(hieu luc|hien hanh|het hieu luc|ap dung|ngay nao|hien nay|hom nay|moi nhat|bay gio|truoc khi sua doi|sau khi sua doi|thoi diem|tinh den|ke tu ngay|nam 20\d{2})\b/.test(fold(q));
}
// Small search vocabulary, not a legal rule database. Phrase boosts only rank
// actual source text; they do not establish applicability or amend a provision.
function searchFocus(q){
 const f=fold(q);
 if(has(f,'nuoi con nuoi')||has(f,'nhan con nuoi'))return null;
 if(!['quyen nuoi con','gianh con','ai nuoi con','ai duoc nuoi con','truc tiep nuoi con','nuoi con sau ly hon','nuoi con sau khi ly hon'].some(x=>has(f,x)))return null;
 const change=has(f,'thay doi')||has(f,'doi nguoi');
 return {change,phrases:['nuoi con','nuoi duong giao duc con','giao con cho','nguoi truc tiep nuoi con','thoa thuan ve nguoi truc tiep nuoi con']};
}
function focusScore(focus,row){
 if(!focus)return 0;
 const heading=fold(row.article_heading),body=fold(row.text);
 if(has(heading,'con nuoi'))return -60;
 const care=has(heading,'nuoi duong giao duc con')&&has(heading,'ly hon');
 const change=has(heading,'thay doi nguoi truc tiep nuoi con');
 const direct=has(heading,'truc tiep nuoi con')&&has(heading,'ly hon');
 if(!(care||change||direct))return -40;
 return (focus.change?(change?95:0):(care?85:0))+(direct?20:0)
  +(has(body,'thoa thuan ve nguoi truc tiep nuoi con')?35:0)
  +(has(body,'giao con cho')?12:0)
  +(focus.change&&change&&has(body,'mot trong cac can cu')?35:0)
  +(has(body,'nguoi truc tiep nuoi con')?12:0)
  +(row.clause?8:0);
}
function ref(question){
 const s=fold(question);
 const doc=question.match(/\b(\d{1,4})[\/_](\d{4})[\/_]([A-ZĐ0-9-]{2,25})\b/i);
 return {document:doc?doc.slice(1).join('/').toUpperCase():null,article:s.match(/\bdieu\s+(\d+[a-z]?)\b/)?.[1]||null,clause:s.match(/\bkhoan\s+(\d+[a-z]?)\b/)?.[1]||null,point:question.normalize('NFC').match(/(?:điểm|diem)\s+([a-zđ])(?=\s|[).,;:]|$)/iu)?.[1]?.toLowerCase()||null,date:question.match(/\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})\b/)?.[0]||null};
}

function resolve(question,history=[]){
 const r=ref(question);let usedContext=false;
 const short=words(question).length<=4&&/^(?:con|the|vay|khoan|diem)\b/.test(fold(question));
 if(short&&(r.clause||r.point||r.article)){
  for(const h of [...history].reverse()){
   if(h.role!=='user'||typeof h.content!=='string')continue;
   const prev=ref(h.content);
   // Do not cross an unrelated user turn. Only one unambiguous prior reference.
   if(!prev.document||(!r.article&&!prev.article))break;
   if(!r.document){r.document=prev.document;usedContext=true;}
   if(!r.article){r.article=prev.article;usedContext=true;}
   if(r.point&&!r.clause&&prev.clause&&r.article===prev.article){r.clause=prev.clause;usedContext=true;}
   // A short follow-up about the same provision must not silently drop its date.
   if(r.document===prev.document&&r.article===prev.article&&!r.date&&temporal(h.content,prev)){
    r.date=prev.date;r.inheritedTemporal=true;usedContext=true;
   }
   break;
  }
 }
 return {...r,usedContext};
}
function pickSnippet(row,q){
 const lines=row.text.split('\n'),tokens=uniq(words(q)),focus=searchFocus(q);
 const ranked=lines.map((s,i)=>({s,i,score:tokens.reduce((n,t)=>n+(words(s).includes(t)?1:0),0)+(focus?focus.phrases.reduce((n,p)=>n+(has(fold(s),p)?p.split(' ').length:0),0):0)})).sort((a,b)=>b.score-a.score||a.i-b.i);
 const best=ranked[0];if(!best)return {excerpt:'',line:row.start_line};
 const start=best.i===0?0:best.i;
 const excerpt=lines.slice(start,start+2).join('\n');
 return {excerpt:excerpt.length>480?excerpt.slice(0,480)+'…':excerpt,line:row.start_line+start};
}
function researchAnswer(question,rows,history=[]){
 if(typeof question!=='string'||!question.trim()||question.length>2000)throw Error('Câu hỏi không hợp lệ');
 if(!Array.isArray(rows))throw Error('Nguồn nghiên cứu không hợp lệ');
 const r=resolve(question,history),tokens=uniq(words(question)).filter(t=>!/^\d+$/.test(t));
 const base={mode:'local_extractive_research',reference:r,legal_verification:false,usable_for_official_answer:false,publication_ready:false};
 const fail=(status,answer)=>({...base,status,answer,citations:[]});
 if((r.clause||r.point)&&!r.article)return fail('clarification_required','Bạn cho biết Điều và mã văn bản cần tra cứu, ví dụ Điều 1, khoản 2 của văn bản 52/2014/QH13.');
 if(r.point&&!r.clause)return fail('clarification_required','Bạn cho biết số khoản chứa điểm cần tìm.');
 // The bundled corpus is not a date-verified snapshot. Never attach it as the
 // answer (including API citations) to a question about applicable law.
 if(temporal(question,r))return fail('effective_date_unverified',
  'Chưa xác minh hiệu lực theo thời điểm yêu cầu. Không trích bản văn chưa kiểm chứng để tránh nhầm với phiên bản đang áp dụng.'
  +(!r.date||!r.document||!r.article?' Hãy cung cấp mã văn bản, Điều/Khoản và ngày cụ thể (YYYY-MM-DD) để tra cứu thông tin phiên bản dự thảo.':'')
  +' Không đủ căn cứ để kết luận pháp lý.');
 let candidates=rows.filter(x=>(!r.document||x.document_code===r.document)&&(!r.article||x.article===r.article)&&(!r.clause||x.clause===r.clause)&&(!r.point||x.point===r.point));
 if(r.article){
  const docs=uniq(candidates.map(x=>x.document_code));
  if(!r.document&&docs.length>1)return fail('clarification_required','Điều này xuất hiện trong nhiều văn bản. Hãy chọn mã văn bản: '+docs.join(', ')+'.');
  candidates=candidates.filter(x=>(r.point?!!x.point:r.clause?!!x.clause&&!x.point:!x.clause&&!x.point));
 }else if(!tokens.length)return fail('clarification_required','Hãy nhập chủ đề cụ thể hoặc mã văn bản kèm Điều, Khoản, Điểm.');
 const phrase=tokens.join(' '),focus=searchFocus(question);
 const duplicateKeys=new Map(),conflicts=new Set();
 for(const x of candidates){const k=x.document_code+'/'+x.key;const prior=duplicateKeys.get(k);if(prior&&prior!==x.text_hash)conflicts.add(k);duplicateKeys.set(k,x.text_hash);}
 if(r.article&&conflicts.size)return fail('conflicting_research_versions','Các hồ sơ nghiên cứu cùng mã văn bản có nội dung khác nhau tại vị trí yêu cầu. Hãy đối chiếu PDF/DOCX trước khi sử dụng.');
 candidates=candidates.filter(x=>!conflicts.has(x.document_code+'/'+x.key));
 const score=row=>{
  if(r.article)return 100;
  const a=new Set(words(row.article_heading)),h=new Set(words(row.heading)),b=new Set(words(row.text));
  const hits=tokens.filter(t=>b.has(t)||h.has(t)||a.has(t));
  if(!hits.length||(tokens.length>=2&&hits.length<Math.max(2,Math.ceil(tokens.length/2))))return 0;
  const heading=words(row.article_heading).join(' '),body=words(row.text).join(' ');
  const pairs=tokens.slice(0,-1).map((t,i)=>t+' '+tokens[i+1]);
  const coverage=hits.length/tokens.length;
  const lexical=coverage*12+hits.reduce((n,t)=>n+(a.has(t)?5:0)+(h.has(t)?2:0)+(b.has(t)?1:0),0)
   +pairs.reduce((n,p)=>n+(has(heading,p)?12:0)+(has(body,p)?5:0),0)
   +(phrase.length>4&&has(heading,phrase)?10:0)+(phrase.length>4&&has(body,phrase)?4:0);
  return lexical+focusScore(focus,row)-(Math.log2(Math.max(16,words(row.text).length))-4)*1.5;
 };
 const ranked=candidates.map(x=>({x,score:score(x)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.x.start_line-b.x.start_line);
 const selected=[],seen=new Set();
 for(const {x} of ranked){const id=x.document_code+'/'+x.article;if(seen.has(id))continue;seen.add(id);selected.push(x);if(selected.length>=3)break;}
 if(!selected.length)return fail('insufficient_evidence','Chưa tìm được đoạn phù hợp trong bộ dữ liệu mẫu của bản demo. Không đủ căn cứ để kết luận pháp lý. Hãy cung cấp mã văn bản và Điều, Khoản, Điểm hoặc bổ sung nguồn đã được đối chiếu.');
 const citations=selected.map(x=>({...pickSnippet(x,question),document_code:x.document_code,title:x.title,article:x.article,clause:x.clause,point:x.point,source_url:x.source_url,source_type:x.source_type,scope:x.scope,draft_id:x.draft_id||null,document_text_hash:x.document_text_hash,text_hash:x.text_hash,legal_verification:false}));
 const chunks=citations.map((x,i)=>'['+(i+1)+'] '+x.document_code+' – Điều '+x.article+(x.clause?', khoản '+x.clause:'')+(x.point?', điểm '+x.point:'')+'\n'+x.excerpt+'\nVị trí dòng '+x.line+' · Nguồn tham chiếu: '+x.source_url+'\n'+(x.draft_id?'Hồ sơ: '+x.draft_id:'Mẫu trích xuất V11, nội dung chưa đối chiếu đầy đủ với bản ký chính thức.'));
 const answer=(r.usedContext?'Đã sử dụng mã văn bản và Điều từ câu hỏi trước.\n\n':'')+(conflicts.size?'Một số hồ sơ có nội dung không thống nhất và đã bị loại khỏi kết quả.\n\n':'')+'Đoạn văn bản nghiên cứu liên quan (chưa kiểm chứng):\n\n'+chunks.join('\n\n')+'\n\nChưa xác minh pháp lý, ngày hiệu lực hoặc sửa đổi bổ sung. Không dùng kết quả này thay cho văn bản chính thức hoặc tư vấn pháp lý.';
 return {...base,status:'research_matches',answer,citations};
}

function checkDateRange(version, referenceDate) {

    if (!isValidDate(referenceDate)) {

        throw new Error(
            "Invalid reference date"
        );
    }

    const from = version.effective_from;
    const to = version.effective_to;


    // Kiem tra quy uoc ngay ket thuc

    if (
        version.effective_to_exclusive !== true
    ) {

        return "invalid_range";
    }


    // Kiem tra ngay bat dau

    if (
        from !== null &&
        !isValidDate(from)
    ) {

        return "invalid_range";
    }


    // Kiem tra ngay ket thuc

    if (
        to !== null &&
        !isValidDate(to)
    ) {

        return "invalid_range";
    }


    // Kiem tra thu tu ngay

    if (
        from !== null &&
        to !== null &&
        from >= to
    ) {

        return "invalid_range";
    }


    // Nam ngoai khoang hieu luc

    if (
        from !== null &&
        referenceDate < from
    ) {

        return "outside_range";
    }

    if (
        to !== null &&
        referenceDate >= to
    ) {

        return "outside_range";
    }


    // Chua biet ngay bat dau

    if (from === null) {

        return "unknown_start";
    }

    return "matched";
}
function lookup(provisionId,date){if(typeof provisionId!=='string'||!isValidDate(date))throw Error('Invalid provision ID or date');const rows=LAW_DEMO_DATA.versions.filter(v=>v.provision_id===provisionId);const statuses=rows.map(v=>({version_id:v.version_id,date_status:checkDateRange(v,date)}));const matched=statuses.filter(v=>v.date_status==='matched');const status=!rows.length?'provision_not_found':statuses.some(v=>v.date_status==='invalid_range')?'invalid_date_range':matched.length>1?'overlapping_versions':statuses.some(v=>v.date_status==='unknown_start')?'insufficient_effective_dates':matched.length?'legal_verification_required':'no_version_for_date';return {status,provision_id:provisionId,reference_date:date,candidates:statuses,version:null,legal_verification:false,usable_for_official_answer:false};}

function naturalLookup(reference){
 if(!reference?.document||!reference.article||!reference.date)return null;
 let date=reference.date;
 if(/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(date)){const [d,m,y]=date.split('/');date=y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0');}
 if(!isValidDate(date))return {status:'invalid_date',legal_verification:false,usable_for_official_answer:false};
 const id=reference.document.replaceAll('/','_')+'_D'+reference.article+(reference.clause?'_K'+reference.clause:'')+(reference.point?'_P'+reference.point:'');
 return lookup(id,date);
}
function formatNaturalLookup(result){
 if(!result)return '';
 const labels={matched:'Khớp khoảng ngày dự thảo',outside_range:'Ngoài khoảng ngày dự thảo',unknown_start:'Thiếu ngày bắt đầu',invalid_range:'Khoảng ngày không hợp lệ'};
 return '\n\nKiểm tra phiên bản nghiên cứu: '+result.status+(result.provision_id?' · '+result.provision_id+' · '+result.reference_date:'')+'\n'+(result.candidates||[]).map(x=>x.version_id+' · '+(labels[x.date_status]||x.date_status)).join('\n')+'\nKhông xác định phiên bản có hiệu lực chính thức khi chưa xác minh.';
}

const flow=LAW_CHAT_POLICY.createFlow({researchAnswer,resolve});
function answer(question,history=[]){const r=flow(question,LAW_DEMO_DATA.rows,history);const dateLookup=r.status==="effective_date_unverified"?naturalLookup(r.reference):null;return {...r,answer:r.answer+formatNaturalLookup(dateLookup),date_lookup:dateLookup};}
globalThis.LAW_DEMO_RESEARCH={answer,ref,resolve,lookup};
})();
