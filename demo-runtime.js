"use strict";
(function(){
    // The online demo never sends questions to a server. Use sessionStorage only,
    // falling back to an in-memory map when browser storage is unavailable.
    const storeKey="law-v13-commerce-demo-conversations";
    let records=[];
    try{
        const data=JSON.parse(sessionStorage.getItem(storeKey)||"[]");
        if(Array.isArray(data))records=data.filter(c=>c&&typeof c._id==="string"&&typeof c.title==="string"&&Array.isArray(c.messages)).slice(0,25);
    }catch{}
    function persist(){
        try{sessionStorage.setItem(storeKey,JSON.stringify(records));}catch{}
    }
    function get(id){const result=records.find(c=>c._id===id);if(!result)throw Error("Không tìm thấy cuộc hội thoại trong phiên này.");return result;}
    function newId(){return globalThis.crypto?.randomUUID?.()||"demo-"+Date.now()+"-"+Math.random().toString(36).slice(2);}
    async function request(url,options={}){
        const method=options.method||"GET";
        if(url==="/api/health"&&method==="GET")return {status:"OK",database:"not_connected",scope:"commercial_contracts",version:"V14-demo"};
        if(url==="/api/conversations"&&method==="GET")return {success:true,conversations:records.map(({_id,title})=>({_id,title}))};
        if(url.startsWith("/api/conversations/")){
            const id=decodeURIComponent(url.split("/").at(-1));
            if(method==="GET")return {success:true,conversation:get(id)};
            if(method==="DELETE"){get(id);records=records.filter(c=>c._id!==id);persist();return {success:true};}
        }
        if(url==="/api/chat"&&method==="POST"){
            const body=JSON.parse(options.body||"{}"),question=typeof body.question==="string"?body.question.trim():"";
            if(!question||question.length>2000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(question))throw Error("Câu hỏi không hợp lệ.");
            const request_id=body.request_id??newId();
            if(typeof request_id!=="string"||!(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(request_id)))throw Error("Mã yêu cầu không hợp lệ.");
            const existing=body.conversationId?get(body.conversationId):null;
            if(!existing&&records.length>=25)throw Error("Bản demo lưu tối đa 25 hội thoại mỗi phiên. Hãy xóa hội thoại không cần thiết.");
            if(existing&&existing.messages.length>=100)throw Error("Hội thoại mẫu đã đạt giới hạn. Hãy mở cuộc trò chuyện mới.");
            const c=existing||{_id:newId(),title:question.slice(0,50),messages:[]};
            const result=LAW_DEMO_RESEARCH.answer(question,c.messages,request_id);
            c.messages.push({role:"user",content:question},{role:"assistant",content:result.answer});
            records=[c,...records.filter(r=>r._id!==c._id)];persist();
            return {success:true,request_id,structured_output:result.output,conversationId:c._id,title:c.title,answer:result.answer,research_status:result.status,analysis:result.analysis,response:result.response,legal_verification:false,usable_for_official_answer:false,date_lookup:result.date_lookup};
        }
        throw Error("Chức năng này không có trong bản demo trực tuyến.");
    }
    globalThis.LAW_DEMO_RUNTIME={request};
})();
