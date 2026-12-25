/* V11.1 local input/output policy. No AI, network, database writes, or legal rules.
   This module is shared by Node and the browser demo. Topic maps are search
   allowlists for the bundled, unverified corpus, not applicability determinations. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.LAW_CHAT_POLICY=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const fold=s=>String(s).normalize('NFC').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
 const topicList=[
  {id:'custody_change',label:'Thay đổi người trực tiếp nuôi con',pattern:/\b(thay doi|doi nguoi|doi quyen)\b.*\b(nuoi con|gianh con)\b/,query:'Thay đổi quyền nuôi con',articles:['84'],missing:['Căn cứ và hoàn cảnh thay đổi người nuôi con','Thỏa thuận hoặc quyết định trước đó']},
  {id:'custody',label:'Quyền nuôi con',pattern:/\b(nuoi con|gianh con|giao con|ai nuoi|con chung|con (?:duoc |moi )?\d{1,2} (?:tuoi|thang)|quyen cham soc con)\b/,query:'Quyền nuôi con',articles:['81','82','83'],missing:['Độ tuổi của con','Hoàn cảnh và điều kiện chăm sóc con','Thỏa thuận về việc trực tiếp nuôi con']},
  {id:'visitation',label:'Quyền thăm nom con',pattern:/\b(tham nom|tham con|gap con|cam gap con)\b/,query:'Quyền thăm nom con sau ly hôn',articles:['82','83'],missing:['Hoàn cảnh và thỏa thuận thăm nom']},
  {id:'support_amount',label:'Mức cấp dưỡng',pattern:/\b(muc cap duong|cap duong bao nhieu|so tien cap duong|tien cap duong)\b/,query:'Mức cấp dưỡng',articles:['116'],missing:['Nhu cầu người được cấp dưỡng và khả năng người cấp dưỡng']},
  {id:'support',label:'Cấp dưỡng',pattern:/\b(cap duong|tien nuoi con|tro cap nuoi con)\b/,query:'Nghĩa vụ cấp dưỡng',articles:['82','107','110','116','117','118','119'],missing:['Nhu cầu của người được cấp dưỡng','Khả năng và hoàn cảnh của người cấp dưỡng']},
  {id:'assets_division',label:'Phân chia tài sản khi ly hôn',pattern:/\b(chia tai san|phan chia tai san|chia nha|chia dat|chia tien|tai san.*ly hon|ly hon.*tai san|chia nha dat)\b/,query:'Chia tài sản khi ly hôn',articles:['59','60','61','62','63','64'],missing:['Nguồn gốc và thời điểm hình thành tài sản','Thỏa thuận về chế độ tài sản']},
  {id:'debt',label:'Nghĩa vụ tài sản và khoản nợ của vợ chồng',pattern:/\b(no chung|no rieng|khoan no|vay no)\b/,query:'Nghĩa vụ chung về tài sản của vợ chồng',articles:['27','37','45','60'],missing:['Ai xác lập nghĩa vụ, mục đích và thời điểm phát sinh','Thỏa thuận và giấy tờ liên quan']},
  {id:'separate_assets',label:'Tài sản riêng',pattern:/\b(tai san rieng)\b/,query:'Tài sản riêng của vợ chồng',primary:['43','1'],articles:['43','44','45','46'],missing:['Nguồn gốc và thời điểm hình thành tài sản','Thỏa thuận về chế độ tài sản']},
  {id:'common_assets',label:'Tài sản chung',pattern:/\b(tai san chung)\b/,query:'Tài sản chung của vợ chồng',primary:['33','1'],articles:['33','34','35','36','37','38'],missing:['Nguồn gốc và thời điểm hình thành tài sản','Thỏa thuận về chế độ tài sản']},
  {id:'assets',label:'Tài sản chung và riêng',pattern:/\b(tai san chung|tai san rieng|tai san|nha dat|tien tiet kiem|no chung|no rieng)\b/,query:'Tài sản chung tài sản riêng vợ chồng',articles:['28','29','33','34','35','37','38','43','44','45','46','47','48'],missing:['Nguồn gốc và thời điểm hình thành tài sản','Thỏa thuận về chế độ tài sản']},
  {id:'unilateral_divorce',label:'Ly hôn theo yêu cầu một bên',pattern:/\b(ly hon don phuong|don phuong ly hon|ly hon mot ben|mot ben yeu cau ly hon|ly hon theo yeu cau cua mot ben)\b/,query:'Ly hôn theo yêu cầu của một bên',articles:['56'],missing:['Yêu cầu và tình tiết liên quan đến ly hôn','Hồ sơ cần đối chiếu']},
  {id:'mutual_divorce',label:'Thuận tình ly hôn',pattern:/\b(thuan tinh ly hon|ly hon thuan tinh)\b/,query:'Thuận tình ly hôn',articles:['55'],missing:['Thỏa thuận của hai bên và vấn đề liên quan']},
  {id:'divorce',label:'Ly hôn',pattern:/\b(ly hon|ly di|cham dut hon nhan)\b/,query:'Tìm hiểu về ly hôn',articles:['51','52','53','54','55','56','57'],missing:['Hai bên thuận tình hay một bên yêu cầu ly hôn','Tình trạng đăng ký kết hôn']},
  {id:'unregistered_marriage',label:'Chung sống không đăng ký kết hôn',pattern:/\b(khong dang ky ket hon|chua dang ky ket hon|chung song.*khong ket hon)\b/,query:'Chung sống không đăng ký kết hôn',articles:['14','15','16'],missing:['Tình trạng đăng ký kết hôn','Tình tiết chung sống và vấn đề cần giải quyết']},
  {id:'marriage_registration',label:'Đăng ký kết hôn',pattern:/\b(dang ky ket hon)\b/,query:'Đăng ký kết hôn',primary:['9','1'],articles:['9','13'],missing:['Tình trạng đăng ký kết hôn']},
  {id:'marriage_conditions',label:'Điều kiện kết hôn',pattern:/\b(dieu kien ket hon|du dieu kien ket hon)\b/,query:'Điều kiện kết hôn',articles:['8'],missing:['Điều kiện cụ thể cần nghiên cứu']},
  {id:'marriage',label:'Kết hôn',pattern:/\b(ket hon|dang ky ket hon|hon nhan|vo chong)\b/,query:'Đăng ký kết hôn',articles:['8','9','10','11','12','13','14','15','16'],missing:['Tình trạng đăng ký kết hôn','Yêu cầu cụ thể cần nghiên cứu']}
 ];
 const unsupported=/\b(hinh su|toi pham|phat tu|trom cap|lua dao|ma tuy|thue thu nhap|tranh chap lao dong|sa thai|hop dong lao dong|luat dat dai|bo luat hinh su|luat doanh nghiep|thanh lap (?:cong ty|doanh nghiep)|bao hiem xa hoi|xu phat hanh chinh|bao luc|xam hai|bao hiem that nghiep|nhan con nuoi|nuoi con nuoi|yeu to nuoc ngoai)\b/;
 const follow=/^(?:con|the con|the thi|vay|nhu vay|bo sung|dinh chinh)\b/;
 const detailed=/\b(chi tiet|chuyen sau|phan tich ky|phan tich chi tiet|doi chieu|so sanh|giai thich them)\b/;
 const unique=a=>[...new Set(a)];
 function analyzeInput(question,reference={},history=[]){
  const f=fold(question),mentions=topicList.filter(t=>t.pattern.test(f));
  let topics=mentions.filter(t=>!(t.id==='custody'&&mentions.some(x=>x.id==='custody_change'))&&!(t.id==='assets'&&mentions.some(x=>x.id==='assets_division')));
  if(topics.some(t=>['debt','separate_assets','common_assets','assets_division'].includes(t.id)))topics=topics.filter(t=>t.id!=='assets');
  if(topics.some(t=>t.id==='assets_division')&&!/\b(tai san rieng|tai san chung la gi|phan biet)\b/.test(f))topics=topics.filter(t=>!['common_assets','separate_assets'].includes(t.id));
  if(topics.some(t=>['unilateral_divorce','mutual_divorce'].includes(t.id)))topics=topics.filter(t=>t.id!=='divorce');
  if(topics.some(t=>t.id==='unregistered_marriage'))topics=topics.filter(t=>!['marriage','marriage_registration'].includes(t.id));
  if(topics.some(t=>['marriage_registration','marriage_conditions'].includes(t.id)))topics=topics.filter(t=>t.id!=='marriage');
  if(topics.some(t=>t.id==='support_amount'))topics=topics.filter(t=>t.id!=='support');
  if(topics.some(t=>!['divorce','marriage'].includes(t.id))&&!/\b(thu tuc ly hon|don ly hon|can cu ly hon|quyen yeu cau ly hon|thuan tinh ly hon|don phuong ly hon)\b/.test(f))topics=topics.filter(t=>t.id!=='divorce');
  if(topics.length>1&&!/\b(dang ky ket hon|dieu kien ket hon|huy ket hon)\b/.test(f))topics=topics.filter(t=>t.id!=='marriage');
  const scenario=/\b(gia su|gia thiet|tinh huong|truong hop)\b|^neu\b/.test(f)||/giả định/iu.test(question);
  const analysis=scenario||/\b(vo toi|chong toi|con toi|chung toi|vo chong toi|phan tich|ai duoc|ai se|co duoc|co quyen|phai lam gi|giai quyet the nao|the nao|nhu the nao)\b/.test(f);
  const isFollow=reference.usedContext||follow.test(f);
  const greet=/^(?:(?:xin )?chao(?: ban| chatbot)?|hello|hi|cam on(?: ban)?|tam biet|ban la ai|ban ten gi)$/.test(f);
  const help=/^(?:(?:huong dan|cach) (?:su dung|dung)(?: chatbot| chat box law)?|ban co the lam gi|chatbot co chuc nang gi|gioi thieu chatbot)$/.test(f);
  const cases=/\b(an le|ban an|vu viec tuong tu|so sanh vu viec)\b/.test(f)&&!/\b(thoi diem ban an|ban an co hieu luc)\b/.test(f);
  const explicit=Boolean(reference.document||reference.article||reference.clause||reference.point);
  const missingRequest=/\b(can (?:bo sung|cung cap|lam ro)|thieu (?:du kien|thong tin))\b/.test(f)&&!explicit;
  let intent=greet?'general_conversation':help?'system_help':cases?'case_search':missingRequest?'clarification':scenario?'hypothetical_scenario':explicit?(isFollow?'follow_up':analysis?'legal_analysis':'legal_search'):analysis?'legal_analysis':isFollow?'follow_up':topics.length?'legal_search':'outside_scope';
  const known=[];
  // Only report substrings actually present; never decide whether a fact is true.
  const normalized=question.normalize('NFC');
  const ages=[...normalized.matchAll(/(?:\bcon|trẻ)\s*(?:được|mới|đã|là)?\s*(\d{1,2})\s*(tuổi|tháng)\b/giu)];
  for(const a of ages.slice(0,3))known.push({label:'Độ tuổi được nêu',evidence:a[0]});
  const consent=normalized.match(/(?:hai bên|cả hai|hai vợ chồng)[^.!?\n]{0,30}(?:đồng ý|muốn|thuận tình)\s+ly hôn/iu);
  if(consent)known.push({label:'Thông tin về yêu cầu ly hôn',evidence:consent[0]});
  const asset=normalized.match(/(?:tài sản|nhà đất|căn nhà|mảnh đất)[^.!?\n]{0,48}(?:trước khi kết hôn|sau khi kết hôn|trong thời kỳ hôn nhân)/iu);
  if(asset)known.push({label:'Thời điểm tài sản được nhắc tới',evidence:asset[0]});
  let missing=unique(topics.flatMap(t=>t.missing));
  if(ages.length)missing=missing.filter(x=>x!=='Độ tuổi của con');
  if(consent)missing=missing.filter(x=>x!=='Hai bên thuận tình hay một bên yêu cầu ly hôn');
  if(asset)missing=missing.filter(x=>x!=='Nguồn gốc và thời điểm hình thành tài sản').concat('Nguồn gốc tài sản và giấy tờ cần đối chiếu');
  const scenarioMode=['legal_analysis','hypothetical_scenario'].includes(intent)||((intent==='follow_up'||intent==='legal_search')&&analysis);
  const mode=scenarioMode?'analysis':explicit?'document':detailed.test(f)?'deep':'quick';
  return {intent,mode,legal_domain:topics.length?'family_law':null,issues:topics.map(t=>({id:t.id,label:t.label})),facts_known:scenarioMode?known:[],facts_missing:scenarioMode?unique(missing).slice(0,5):[],unsupported_scope:unsupported.test(f),inherited_context:!!reference.usedContext,topic_ids:topics.map(t=>t.id)};
 }
 const limitation='Dữ liệu chưa được xác minh pháp lý, hiệu lực và sửa đổi liên quan. Chỉ dùng để nghiên cứu; không đủ căn cứ kết luận vụ việc.';
 const noResult='Chưa có nguồn phù hợp trong kho nghiên cứu hiện tại. Vui lòng nêu chủ đề cụ thể hoặc mã văn bản kèm Điều, Khoản, Điểm.';
 function formatCitation(c,i){
  return '['+(i+1)+'] '+c.document_code+' – Điều '+c.article+(c.clause?', khoản '+c.clause:'')+(c.point?', điểm '+c.point:'')+'\n'+c.excerpt+'\nVị trí dòng '+c.line+' · Nguồn tham chiếu: '+c.source_url+'\nTrạng thái: Chưa xác minh';
 }
 function compose(result,analysis){
  if(result.status!=='research_matches')return result.answer;
  const parts=[];
  const isAnalysis=analysis.mode==='analysis'||analysis.intent==='hypothetical_scenario'||analysis.intent==='legal_analysis';
  if(isAnalysis){
   parts.push('Vấn đề nghiên cứu\n'+(analysis.issues.length?analysis.issues.map(t=>'• '+t.label).join('\n'):'• Tra cứu căn cứ theo yêu cầu; chưa phân loại đầy đủ tình huống.'));
   if(analysis.facts_known.length)parts.push('Dữ kiện được nêu (chưa kiểm chứng)\n'+analysis.facts_known.map(f=>'• '+f.label+': '+f.evidence).join('\n'));
   if(analysis.facts_missing.length)parts.push('Dữ kiện cần làm rõ\n'+analysis.facts_missing.map(x=>'• '+x).join('\n'));
  }else if(result.reference?.usedContext)parts.push('Đã dùng mã văn bản và Điều từ lượt hỏi trước.');
  parts.push('Căn cứ liên quan\n\n'+result.citations.map(formatCitation).join('\n\n'));
  if(isAnalysis)parts.push('Kết quả nghiên cứu\nChỉ xác định được các hướng tra cứu trên. Cần đối chiếu dữ kiện và văn bản chính thức trước khi đánh giá tình huống.');
  if(analysis.issues.length>result.citations.length)parts.push('Phạm vi phản hồi\nMột số vấn đề chưa có đoạn phù hợp hoặc trùng căn cứ; hãy hỏi riêng từng vấn đề để nghiên cứu tiếp.');
  parts.push('Giới hạn\n'+limitation);
  return parts.join('\n\n');
 }
 // Keep citations bounded and attributable to the exact stored span.
 function boundedCitation(c,rows,exact){
  const same=rows.filter(r=>r.document_code===c.document_code&&r.article===c.article&&(!c.clause||r.clause===c.clause)&&(!c.point||r.point===c.point)&&r.start_line<=c.line&&r.end_line>=c.line&&r.key);
  let row=same.find(r=>r.key==='article:'+c.article+(c.clause?'/clause:'+c.clause:'')+(c.point?'/point:'+c.point:'')&&r.text_hash===c.text_hash);
  if(!row)return null;
  let line=c.line;
  if(!exact){
   // If a parent excerpt begins on its heading, resolve to the first child
   // only when that child's text begins on the next source line.
   if(!row.clause&&line===row.start_line){
    const child=rows.filter(r=>r.document_code===row.document_code&&r.article===row.article&&r.clause&&r.start_line===line+1).sort((a,b)=>Number(!!b.point)-Number(!!a.point))[0];
    if(child&&child.text_hash&&child.document_text_hash===row.document_text_hash){row=child;line=child.start_line;}
   }
   const deeper=rows.filter(r=>r.document_code===row.document_code&&r.document_text_hash===row.document_text_hash&&r.article===row.article&&(!row.clause||r.clause===row.clause)&&(!row.point||r.point===row.point)&&r.start_line<=line&&r.end_line>=line).sort((a,b)=>(Number(!!b.clause)+Number(!!b.point))-(Number(!!a.clause)+Number(!!a.point)));
   if(deeper.length)row=deeper[0];
  }
  // Never spill into a sibling provision: locate the line in the selected row.
  const start=line-row.start_line,lines=row.text.split('\n');
  let excerpt=lines.slice(start,start+2).join('\n').trim();
  if(!excerpt)return null;
  if(excerpt.length>360){const cut=excerpt.slice(0,360),n=cut.lastIndexOf(' ');excerpt=cut.slice(0,n>250?n:360)+'…';}
  return {...c,article:row.article,clause:row.clause,point:row.point,excerpt,line,text_hash:row.text_hash,document_text_hash:row.document_text_hash,legal_verification:false};
 }
 function createFlow({researchAnswer,resolve}){
  if(typeof researchAnswer!=='function'||typeof resolve!=='function')throw Error('Thiếu module truy xuất');
  return function run(question,rows,history=[]){
   if(typeof question!=='string'||!question.trim()||question.length>2000)throw Error('Câu hỏi không hợp lệ');
   const r=resolve(question,history),a=analyzeInput(question,r,history),f=fold(question);
   const base={mode:'local_extractive_research',reference:r,analysis:a,legal_verification:false,usable_for_official_answer:false,publication_ready:false};
   const finish=(status,answer,citations=[])=>{
    const result={...base,status,answer,citations};
    const formatted=compose(result,a);
    return {...result,answer:formatted,response:{intent:a.intent,mode:a.mode,issues:a.issues,facts_known:a.facts_known,facts_missing:a.facts_missing,evidence_count:citations.length,status,legal_verification:false,usable_for_official_answer:false}};
   };
   const fail=(status,answer)=>finish(status,answer);
   if(a.intent==='general_conversation')return fail('general_conversation','Tôi là CHAT_BOX LAW, công cụ tra cứu dữ liệu pháp luật phục vụ nghiên cứu. Bạn muốn tìm hiểu chủ đề hay Điều, Khoản, Điểm nào?');
   if(a.intent==='system_help')return fail('system_help','Bạn có thể nhập một chủ đề, mã văn bản và Điều/Khoản/Điểm, hoặc mô tả tình huống giả định. Hãy dùng dữ liệu giả; công cụ không thay thế tư vấn pháp lý.');
   const many=(f.match(/\bdieu\s+\d+[a-z]?\b/g)||[]).length>1||(f.match(/\bkhoan\s+\d+[a-z]?\b/g)||[]).length>1||(question.match(/\b\d{1,4}[\/_]\d{4}[\/_][A-ZĐ0-9-]{2,25}\b/gi)||[]).length>1||/\b(?:dieu|khoan)\s+\d+[a-z]?\s+(?:va|den|toi|hoac)\s+\d+\b/.test(f);
   if(many)return fail('clarification_required','Bạn đang hỏi nhiều điều khoản hoặc văn bản. Hãy chọn từng Điều/Khoản/Điểm và mã văn bản để tránh ghép nhầm nguồn.');
   const temporal=!!r.date||r.inheritedTemporal||/\b(hieu luc|hien hanh|het hieu luc|ap dung|ngay nao|hien nay|hom nay|moi nhat|bay gio|truoc khi sua doi|sau khi sua doi|thoi diem|tinh den|ke tu ngay|nam 20\d{2})\b/.test(f);
   if(temporal){const x=researchAnswer(question,rows,history);return finish(x.status,x.answer,[]);}
   if(a.intent==='case_search')return fail('case_data_unavailable','Bản nghiên cứu này chưa có kho án lệ, bản án đủ điều kiện để so sánh vụ việc. Hãy cung cấp mã nguồn để tra cứu riêng; không sử dụng tình huống giả định thay cho căn cứ pháp luật.');
   if(a.unsupported_scope&&a.mode==='analysis')return fail('insufficient_evidence','Tình huống vượt phạm vi kho nghiên cứu hiện tại. Hãy thu hẹp vấn đề hoặc tra cứu một điều khoản riêng; chưa đủ căn cứ đánh giá vụ việc.');
   if(r.article||r.clause||r.point){
    const x=researchAnswer(question,rows,history);
    if(x.status!=='research_matches')return fail(x.status,x.answer);
    const citations=x.citations.map(c=>boundedCitation(c,rows,true)).filter(Boolean).slice(0,1);
    return citations.length?finish('research_matches','',citations):fail('insufficient_evidence',noResult);
   }
   if(r.document)return fail('clarification_required','Bạn đã nêu mã văn bản. Hãy cho biết Điều, Khoản hoặc chủ đề cụ thể cần tìm; hệ thống không trả toàn bộ văn bản.');
   // Do not carry dates or conclusions across unrelated topics. A follow-up
   // after a dated request needs its timeframe confirmed explicitly.
   if(follow.test(f)){
    const prior=[...history].reverse().find(h=>h.role==='user'&&typeof h.content==='string');
    if(prior&&(/\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}/.test(prior.content)||/\b(hieu luc|hien hanh|hien nay|ap dung)\b/.test(fold(prior.content))))return fail('clarification_required','Câu trước có yêu cầu về thời điểm/hiệu lực. Bạn hãy nêu lại mã văn bản, điều khoản và ngày cần kiểm tra để không dùng nhầm phiên bản.');
   }
   if(a.unsupported_scope)return fail('insufficient_evidence','Tình huống có nội dung ngoài phạm vi kho nghiên cứu hiện tại. Chưa đủ căn cứ để đánh giá; hãy thu hẹp vào chủ đề hôn nhân, gia đình hoặc nêu rõ điều khoản cần tra cứu.');
   if(a.intent==='clarification')return fail('clarification_required','Bạn hãy nêu tình huống giả định và vấn đề cụ thể cần nghiên cứu. Nếu có, bổ sung thời điểm và dữ kiện liên quan, không nhập thông tin riêng tư.');
   const ts=topicList.filter(t=>a.topic_ids.includes(t.id));
   if(!ts.length)return fail(a.intent==='follow_up'?'clarification_required':'insufficient_evidence',a.intent==='follow_up'?'Bạn muốn tiếp tục về Điều/Khoản nào hoặc chủ đề nào? Hãy nêu rõ để tránh dùng nhầm ngữ cảnh.':noResult);
   const chosen=[],seen=new Set();
   const cap=a.mode==='deep'?3:a.mode==='analysis'?3:2;
   for(const t of ts){
    if(chosen.length>=cap)break;
    const subset=rows.filter(row=>row.document_code==='52/2014/QH13'&&t.articles.includes(row.article));
    if(!subset.length)continue;
    const searchQuery=t.id==='support'&&/\b(con|nuoi con)\b/.test(f)?'Cấp dưỡng nuôi con':t.query;
    const primary=t.primary&&subset.filter(row=>row.article===t.primary[0]&&row.clause===t.primary[1]&&!row.point);
    const x=researchAnswer(searchQuery,a.mode!=='deep'&&primary?.length?primary:subset,[]);
    if(x.status!=='research_matches')continue;
    const perTopic=a.mode==='deep'&&ts.length===1?cap:1;
    for(const c of x.citations.slice(0,perTopic)){
     const b=boundedCitation(c,subset,false);
     if(!b)continue;
     const k=b.document_code+'/'+b.article;
     if(seen.has(k))continue;
     seen.add(k);chosen.push(b);
     if(chosen.length>=cap)break;
    }
   }
   if(!chosen.length)return fail('insufficient_evidence',noResult);
   return finish('research_matches','',chosen);
  };
 }
 return {analyzeInput,createFlow,fold};
});
