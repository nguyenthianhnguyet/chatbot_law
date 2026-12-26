'use strict';
(function(){
 const data=LAW_COMMERCE_GUIDE,lang=LAW_LANG,mesh=LAW_MESH,ref=LAW_REF;
 const limitation='Bản demo chỉ có hướng tra cứu, không chứa nguyên văn điều luật/án lệ đã rà soát; không xác định trách nhiệm pháp lý.';
 function answer(raw,history=[],request_id=crypto.randomUUID()){
  const question=raw.trim(),reference=ref.resolve(question,history),analysis={intent:ref.intent(question)},route=mesh.route(question,analysis,reference);
  const f=lang.fold(question);
  const scenario=route.route_kind==='economic'&&!route.explicit_article&&(/\b(?:ben mua|ben ban|cong ty [a-z]|chung toi|toi da|gia su|gia dinh|tinh huong|da nhan hang|da giao hang|da thanh toan|chua thanh toan|chua tra tien)\b/.test(f)||/\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}/.test(question));
  const facts=scenario?lang.economicFacts(question.normalize('NFC')):[],issues=route.topics.map(id=>({id,label:mesh.labels[id]})),missing=[];
  let status='out_of_scope',summary='Câu hỏi ngoài phạm vi hợp đồng thương mại. Hãy hỏi về mua bán hàng hóa, giao nhận, thanh toán hoặc vi phạm hợp đồng.',logic={status:'not_formalized',engine:'none',legal_verification:false},locators=[],precedentReferences=[];
  if(route.status==='non_legal'){status='non_legal';summary='CHAT_BOX LAW hỗ trợ nghiên cứu hợp đồng thương mại. Bạn muốn xem chủ đề nào?';}
  else if(route.status==='clarification_required'){status='needs_information';summary=reference.ambiguous?'Bạn đã nêu nhiều tham chiếu. Hãy chọn một tham chiếu cho mỗi lượt.':reference.point&&!reference.clause?'Bạn hãy nêu Khoản chứa Điểm cần tra cứu, kèm Điều và mã văn bản nếu chưa có ngữ cảnh.':reference.clause&&!reference.article?'Bạn hãy nêu Điều chứa Khoản cần tra cứu và mã văn bản.':'Hãy chọn mã văn bản thương mại và Điều cần tra cứu.';}
  else if(route.route_kind==='economic'){
   const source=data.sources.find(s=>s.id==='vbhn-113-2025');
   const selected=data.guides.filter(x=>route.explicit_article?x.article===route.explicit_article&&x.clause===(reference.clause||null)&&x.point===(reference.point||null):!x.clause&&route.topics.includes(x.topic)).sort((a,b)=>route.topics.indexOf(a.topic)-route.topics.indexOf(b.topic)||Number(a.article)-Number(b.article));
   for(const x of selected){if(route.explicit_article||!locators.some(y=>y.topic===x.topic))locators.push({...x,document_code:source.code,source_url:source.pdf+'#page='+x.page,kind:'research_locator',legal_verification:false});if(locators.length===3)break;}
   if(locators.length)precedentReferences=data.precedent_references.filter(x=>route.topics.includes('late_interest')||route.explicit_article&&x.articles.includes(route.explicit_article)).slice(0,1).map(x=>({...x,source_url:data.sources.find(s=>s.id===x.source_id).url}));
   const parts=[];
   if(scenario){
    parts.push('Vấn đề nghiên cứu\n• Lĩnh vực: '+route.labels.join(' / ')+'\n'+issues.map(x=>'• '+x.label).join('\n'));
    if(facts.length)parts.push('Dữ kiện được nêu (chưa kiểm chứng)\n'+facts.map(x=>'• '+x.label+': '+x.evidence).join('\n'));
    const has=id=>facts.some(x=>x.id===id&&x.status==='affirmed');
    if(route.topics.includes('payment_obligation')){
     if(!has('due_date'))missing.push('Hợp đồng quy định hạn thanh toán vào ngày nào?');
     if(!has('payment_date')&&!facts.some(x=>x.id==='payment_state'&&x.status==='negated'))missing.push('Ngày thanh toán thực tế hoặc xác nhận chưa thanh toán');
     missing.push('Chứng từ giao nhận và điều khoản thanh toán cần đối chiếu');
    }else missing.push('Nêu yêu cầu cụ thể và hợp đồng hoặc chứng từ liên quan');
    if(route.international_context)missing.push('Yếu tố xuyên biên giới và thỏa thuận luật áp dụng cần đối chiếu');
    if(route.topics.includes('contract_breach'))missing.push('Điều khoản bị cho là vi phạm và hồ sơ thực hiện hợp đồng');
    if(route.topics.includes('contract_damages'))missing.push('Chứng từ chứng minh tổn thất');
    if(route.topics.includes('late_interest'))missing.push('Số tiền, thời điểm và thỏa thuận liên quan đến trả chậm');
    if(missing.length)parts.push('Dữ kiện cần làm rõ\n'+missing.map(x=>'• '+x).join('\n'));
    const due=facts.find(x=>x.id==='due_date'&&x.status==='affirmed'),paid=facts.find(x=>x.id==='payment_date'&&x.status==='affirmed');
    if(due&&paid&&route.topics.includes('payment_obligation')){
     const after=due.value<paid.value,delta=(Date.parse(paid.value)-Date.parse(due.value))/86400000;logic={status:'browser_date_comparison',engine:'browser_local',after_due_date:after,calendar_delta_days:delta,legal_verification:false};
     parts.push('Kiểm tra logic\nTheo hai ngày được nêu, ngày thanh toán '+(after?'sau':'không sau')+' ngày đến hạn. Chênh lệch ngày lịch: '+logic.calendar_delta_days+' ngày. Chỉ là so sánh ngày trong trình duyệt; chưa kiểm định bằng Lean 4.');
    }
   }else {
    parts.push(route.explicit_article?'Yêu cầu tra cứu '+ref.label(reference):'Chủ đề: '+(issues.map(x=>x.label).join(', ')||'Luật Thương mại'));
    if(reference.usedContext)parts.push('Đã kế thừa mã văn bản và cấp tham chiếu phù hợp từ hội thoại hiện tại.');
    if(reference.clause||reference.point)parts.push('Chỉ mục cấp Điều/Khoản/Điểm; chưa xác minh nội dung hoặc hiệu lực pháp lý.');
    if(route.explicit_article&&!locators.length)parts.push('Không tìm thấy '+ref.label(reference)+' trong kho hướng tra cứu nghiên cứu hiện tại. Hãy kiểm tra lại số điều hoặc mã văn bản. Kết quả này không khẳng định điều luật không tồn tại trong văn bản chính thức.');
   }
   if(reference.date&&route.explicit_article)parts.push('Chưa xác nhận phiên bản có hiệu lực tại ngày yêu cầu.');
   if(locators.length)parts.push('Hướng tra cứu (không phải nguyên văn điều luật)\n\n'+locators.map(x=>'Điều '+x.article+(x.clause?', khoản '+x.clause:'')+(x.point?', điểm '+x.point:'')+' — '+x.label+'\n'+x.prompt+'\nNguồn đối chiếu: '+x.source_url).join('\n\n'));
   if(precedentReferences.length)parts.push('Hướng tra cứu án lệ (chưa xác minh bản công bố)\n\n'+precedentReferences.map(x=>'Án lệ '+x.number+' — '+x.prompt+'\nNguồn tham chiếu: '+x.source_url).join('\n'));
   parts.push('Giới hạn\n'+limitation);summary=parts.join('\n\n');
   status=missing.length?'needs_information':locators.length?'research_only':'insufficient_evidence';
  }
  const output={schema_version:'output/0.2-local',request_id,status,summary,evidence:[],research_locators:locators,precedent_references:precedentReferences,missing_information:missing,facts,issues,route,reference,guide_storage:{origin:route.route_kind==='economic'?'bundled_commerce_v132':'not_queried',status:route.route_kind==='economic'?(locators.length?'ready':'no_match'):'no_query',retrieved_count:locators.length},official_precedents:[],logic,verification_status:'unverified',legal_verification:false,usable_for_official_answer:false,publication_ready:false,model_version:'V14-browser-demo',limitations:[limitation]};
  return {answer:summary,status,analysis:{intent:analysis.intent,issues,facts_known:facts,facts_missing:missing},citations:[],reference,output,response:{status,evidence_count:0,legal_verification:false},legal_verification:false,usable_for_official_answer:false,date_lookup:null};
 }
 globalThis.LAW_DEMO_RESEARCH={answer};
})();
