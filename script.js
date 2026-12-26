"use strict";
const $=id=>document.getElementById(id);
const chatForm=$("chatForm"),userInput=$("userInput"),chatMessages=$("chatMessages");
const newChat=$("newChat"),historyEl=$("history"),historySearch=$("historySearch");
const sendBtn=$("sendBtn"),chatTitle=$("chatTitle"),backendStatus=$("backend"),databaseStatus=$("database");
const welcomeHTML=chatMessages.innerHTML;
const feedback=$("feedback"),charCount=$("charCount"),themeToggle=$("themeToggle");
const sidebar=$("sidebar"),openSidebarButton=$("openSidebar"),closeSidebarButton=$("closeSidebar"),sidebarOverlay=$("sidebarOverlay");
const mobile=window.matchMedia("(max-width: 760px)");
let currentConversationId=null,isLoading=false,conversations=[],feedbackTimer;

async function requestAPI(url,options={}){return LAW_DEMO_RUNTIME.request(url,options);}
function showFeedback(message,error=false){
    clearTimeout(feedbackTimer);
    feedback.textContent=message;
    feedback.classList.toggle("error",error);
    feedback.hidden=false;
    feedbackTimer=setTimeout(()=>{feedback.hidden=true;},error?9000:3500);
}
function updateInput(){
    userInput.style.height="auto";
    userInput.style.height=Math.min(userInput.scrollHeight,132)+"px";
    charCount.textContent=userInput.value.length+"/2000";
    sendBtn.disabled=isLoading||!userInput.value.trim()||userInput.value.length>2000;
}
function setLoading(value){
    isLoading=value;
    chatForm.setAttribute("aria-busy",String(value));
    newChat.disabled=value;
    userInput.disabled=value;
    historySearch.disabled=value;
    historyEl.querySelectorAll("button").forEach(b=>b.disabled=value);
    chatMessages.querySelectorAll(".suggestion").forEach(b=>b.disabled=value);
    updateInput();
}
async function checkStatus(){
    try{
        const data=await requestAPI("/api/health");
        backendStatus.textContent="Tra cứu mẫu: Sẵn sàng";
        backendStatus.dataset.state="connected";
        databaseStatus.textContent="MongoDB: Không kết nối";
        databaseStatus.dataset.state="preview";
        $("connectionDot").dataset.state="connected";
    }catch{
        backendStatus.textContent="Tra cứu mẫu: Không sẵn sàng";
        databaseStatus.textContent="MongoDB: Không kết nối";
        backendStatus.dataset.state=databaseStatus.dataset.state=$("connectionDot").dataset.state="offline";
    }
}
function scrollBottom(){
    chatMessages.scrollTop=chatMessages.scrollHeight;
}
// Always treat backend text as text. Linkify only safe HTTPS URLs.
function appendSafeText(node,content){
    for(const value of String(content).split(/(https:\/\/[^\s<>"']+)/g)){
        try{
            if(!value.startsWith("https://"))throw Error("not a link");
            const u=new URL(value);
            if(u.protocol!=="https:"||u.username||u.password)throw Error("invalid URL");
            const a=document.createElement("a");
            a.href=u.href;a.textContent=value;a.target="_blank";a.rel="noopener noreferrer";
            node.append(a);
        }catch{node.append(document.createTextNode(value));}
    }
}
// Legacy answers remain readable; V11.1 renders each source as its own card.
function renderAnswer(node,content){
    node.replaceChildren();
    const text=String(content);
    const sections=text.split(/\n\n(?=(?:\[\d+\]\s+\d{1,4}\/\d{4}\/|Vấn đề nghiên cứu\n|Dữ kiện được nêu \(chưa kiểm chứng\)\n|Dữ kiện cần làm rõ\n|Căn cứ liên quan(?:\n|$)|Điều \d+(?:, khoản \d+[a-z]?)?(?:, điểm [a-zđ])? — |Hướng tra cứu án lệ[^\n]*\n|Án lệ \d+\/\d{4}\/AL — |Hướng tra cứu \(không phải nguyên văn điều luật\)\n|Kiểm tra logic\n|Kết quả nghiên cứu\n|Phạm vi phản hồi\n|Giới hạn\n))/u);
    const headings=/^(Vấn đề nghiên cứu|Dữ kiện được nêu \(chưa kiểm chứng\)|Dữ kiện cần làm rõ|Căn cứ liên quan|Hướng tra cứu án lệ[^\n]*|Hướng tra cứu \(không phải nguyên văn điều luật\)|Kiểm tra logic|Kết quả nghiên cứu|Phạm vi phản hồi|Giới hạn)(?:\n|$)/u;
    if(!text.includes("Căn cứ liên quan\n\n")&&!text.includes("Hướng tra cứu (không phải nguyên văn điều luật)")&&!headings.test(text)){appendSafeText(node,text);return;}
    const wrap=document.createElement("div");wrap.className="answer-sections";
    for(const section of sections){
        if(!section.trim())continue;
        if(section.startsWith("Căn cứ liên quan\n\n")){
            const title=document.createElement("h3");title.className="answer-heading";title.textContent="Căn cứ liên quan";wrap.append(title);
            appendPart(section.slice("Căn cứ liên quan\n\n".length));continue;
        }
        appendPart(section);
    }
    function appendPart(part){
        const lines=part.split("\n"),citation=/^(?:\[\d+\]\s+\d{1,4}\/\d{4}\/|Điều \d+(?:, khoản \d+[a-z]?)?(?:, điểm [a-zđ])? — |Án lệ \d+\/\d{4}\/AL — )/.test(lines[0]);
        const heading=headings.test(part);
        const section=document.createElement("section");section.className=citation?"answer-source":heading&&lines[0]==="Giới hạn"?"answer-warning":"answer-section";
        if(citation||heading){
            const title=document.createElement(citation?"h4":"h3");title.className=citation?"answer-source-title":"answer-heading";title.textContent=lines.shift();section.append(title);
        }
        for(const line of lines){
            if(!line.trim())continue;
            const row=document.createElement("p");row.className=(line.startsWith("Vị trí dòng")||(line.startsWith("Nguồn đối chiếu:")||line.startsWith("Nguồn tham chiếu:")))?"answer-source-meta":line.startsWith("Trạng thái:")?"answer-source-status":"answer-line";
            appendSafeText(row,line);section.append(row);
        }
        // Demo navigates to public locator metadata, not pending source excerpts.
        const ref=part.match(/^Điều (\d+)(?:, khoản (\d+[a-z]?))?(?:, điểm ([a-zđ]))? — /u);
        let demoLink="";
        if(ref&&part.split("\n").some(line=>/^Nguồn đối chiếu: https:\/\/datafiles\.chinhphu\.vn\/cpp\/files\/vbpq\/2025\/9\/113-vbhn-vpqh\.pdf#page=\d+$/.test(line.trim()))){
            const id="a"+ref[1]+(ref[2]?"-k"+ref[2]:"")+(ref[3]?"-p"+ref[3]:"");
            demoLink="./review-demo.html?id="+encodeURIComponent(id);
        }else if(/^Án lệ 09\/2016\/AL — /u.test(part)&&part.split("\n").some(line=>line.trim()==="Nguồn tham chiếu: https://www.toaan.gov.vn/webcenter/ShowProperty?nodeId=%2FUCMServer%2FTAND198960#page=5")){
            demoLink="./review-demo.html?type=precedent";
        }
        if(demoLink){
            const link=document.createElement("a");link.className="answer-source-meta";link.href=demoLink;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Mở màn hình rà soát (demo chỉ mục)";
            section.append(link);
        }
        wrap.append(section);
    }
    node.append(wrap);
}
async function copyText(text){
    try{
        await navigator.clipboard.writeText(text);
        showFeedback("Đã sao chép câu trả lời.");
    }catch{showFeedback("Không thể sao chép tự động. Bạn có thể bôi đen nội dung và nhấn Ctrl + C.",true);}
}
function finishBot(message,content){
    message.classList.remove("pending");
    message.removeAttribute("aria-busy");
    const node=message.querySelector(".message-content");
    renderAnswer(node,content);
    const actions=document.createElement("div");actions.className="message-actions";
    const button=document.createElement("button");button.type="button";button.className="copy-answer";
    button.textContent="Sao chép";button.setAttribute("aria-label","Sao chép câu trả lời");
    button.addEventListener("click",()=>copyText(String(content)));
    actions.append(button);message.querySelector(".message-actions")?.remove();message.append(actions);
}
function addMessage(content,type,pending=false){
    const message=document.createElement("article");
    message.className="message "+type+(pending?" pending":"");
    const label=document.createElement("div");label.className="message-label";
    if(type==="bot"){
        const avatar=document.createElement("span");avatar.className="message-avatar";avatar.textContent="⚖";avatar.setAttribute("aria-hidden","true");
        label.append(avatar,document.createTextNode("LAW AI"));
    }else label.textContent="Bạn";
    const body=document.createElement("div");body.className="message-content";
    message.append(label,body);
    if(type==="bot"&&!pending)finishBot(message,content);
    else body.textContent=content;
    if(pending){message.setAttribute("aria-busy","true");body.setAttribute("role","status");}
    chatMessages.append(message);scrollBottom();return message;
}
function normalizeSearch(value){return String(value).toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d");}
function renderHistory(){
    historyEl.replaceChildren();
    const filter=normalizeSearch(historySearch.value.trim());
    const visible=conversations.filter(c=>normalizeSearch(c.title).includes(filter));
    if(!visible.length){
        const empty=document.createElement("p");empty.className="empty-history";
        empty.textContent=filter?"Không tìm thấy cuộc hội thoại.":"Chưa có cuộc hội thoại.";
        historyEl.append(empty);return;
    }
    for(const conversation of visible){
        const item=document.createElement("div");item.className="history-item";
        const selected=conversation._id===currentConversationId;
        if(selected)item.classList.add("active");
        const title=document.createElement("button");title.type="button";title.className="history-title";
        const text=document.createElement("span");text.textContent=conversation.title;title.append(text);
        title.title=conversation.title;title.disabled=isLoading;
        if(selected)title.setAttribute("aria-current","true");
        title.addEventListener("click",()=>openConversation(conversation._id));
        const remove=document.createElement("button");remove.type="button";remove.className="delete-chat";remove.textContent="×";
        remove.title="Xóa hội thoại";remove.setAttribute("aria-label","Xóa "+conversation.title);remove.disabled=isLoading;
        remove.addEventListener("click",()=>deleteConversation(conversation._id));
        item.append(title,remove);historyEl.append(item);
    }
}
async function loadConversations(){
    try{
        const data=await requestAPI("/api/conversations");
        if(!Array.isArray(data.conversations))throw Error("Danh sách hội thoại không hợp lệ.");
        conversations=data.conversations;renderHistory();
    }catch{
        showFeedback("Không thể tải lịch sử hội thoại.",true);
        if(!conversations.length)historyEl.textContent="Không thể tải lịch sử hội thoại.";
    }
}
function hideWelcome(){$("welcome")?.remove();}
function resetChat(){
    currentConversationId=null;chatTitle.textContent="CHAT_BOX LAW";
    chatMessages.innerHTML=welcomeHTML;chatMessages.scrollTop=0;
    userInput.value="";updateInput();renderHistory();
}
async function openConversation(id){
    if(isLoading)return;
    setLoading(true);closeSidebar(false);
    try{
        const data=await requestAPI("/api/conversations/"+encodeURIComponent(id)),c=data.conversation;
        if(!c||!Array.isArray(c.messages))throw Error("Hội thoại không hợp lệ.");
        currentConversationId=c._id;chatTitle.textContent=c.title;chatMessages.replaceChildren();
        userInput.value="";updateInput();
        if(!c.messages.length)chatMessages.innerHTML=welcomeHTML;
        else for(const m of c.messages)addMessage(m.content,m.role==="user"?"user":"bot");
        await loadConversations();scrollBottom();
    }catch(e){showFeedback(e.message,true);}
    finally{setLoading(false);userInput.focus();}
}
async function startNewChat(){
    if(isLoading)return;
    setLoading(true);closeSidebar(false);
    try{historySearch.value="";resetChat();await loadConversations();}
    finally{setLoading(false);userInput.focus();}
}
async function deleteConversation(id){
    if(isLoading)return;
    if(!confirm("Bạn có chắc chắn muốn xóa cuộc hội thoại này?\nDữ liệu đã xóa không thể khôi phục từ giao diện."))return;
    setLoading(true);
    try{
        await requestAPI("/api/conversations/"+encodeURIComponent(id),{method:"DELETE"});
        if(currentConversationId===id)resetChat();
        await loadConversations();showFeedback("Đã xóa hội thoại.");
    }catch(e){showFeedback(e.message,true);}
    finally{setLoading(false);if(!mobile.matches||!document.body.classList.contains("sidebar-open"))userInput.focus();}
}
async function sendMessage(){
    const question=userInput.value.trim();
    if(!question||isLoading)return;
    if(question.length>2000){showFeedback("Câu hỏi không được vượt quá 2000 ký tự.",true);return;}
    setLoading(true);hideWelcome();
    const userMessage=addMessage(question,"user");userInput.value="";updateInput();
    const loadingMessage=addMessage("Đang phân loại câu hỏi và tìm căn cứ…","bot",true);
    try{
        const request_id=crypto.randomUUID();
        const data=await requestAPI("/api/chat",{
            method:"POST",headers:{"Content-Type":"application/json"},
            body:JSON.stringify({question,conversationId:currentConversationId,request_id})
        });
        if(typeof data.answer!=="string"||data.request_id!==request_id||data.structured_output?.request_id!==request_id)throw Error("Phản hồi không khớp mã yêu cầu.");
        currentConversationId=data.conversationId;chatTitle.textContent=data.title;
        finishBot(loadingMessage,data.answer);scrollBottom();await loadConversations();
    }catch(e){
        userMessage.remove();loadingMessage.remove();userInput.value=question;
        if(!chatMessages.children.length)chatMessages.innerHTML=welcomeHTML;
        showFeedback(e.message+" Hãy kiểm tra lịch sử trước khi gửi lại.",true);
        await loadConversations();
    }finally{setLoading(false);userInput.focus();}
}
// Local preference only: no account, network or database changes.
function setTheme(value,save=true){
    const dark=value==="dark";
    document.documentElement.dataset.theme=dark?"dark":"light";
    themeToggle.setAttribute("aria-pressed",String(dark));
    themeToggle.setAttribute("aria-label",dark?"Bật chế độ sáng":"Bật chế độ tối");
    themeToggle.querySelector(".theme-icon").textContent=dark?"☀":"☾";
    themeToggle.querySelector(".theme-label").textContent=dark?"Sáng":"Tối";
    if(save)try{localStorage.setItem("law-v11-demo-theme",dark?"dark":"light");}catch{}
}
try{
    const saved=localStorage.getItem("law-v11-theme");
    setTheme(saved==="dark"?"dark":"light",false);
}catch{setTheme("light",false);}
themeToggle.addEventListener("click",()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
function openSidebar(){
    if(!mobile.matches)return;
    document.body.classList.add("sidebar-open");sidebarOverlay.hidden=false;sidebar.inert=false;
    document.querySelector(".main").inert=true;
    openSidebarButton.setAttribute("aria-expanded","true");closeSidebarButton.focus();
}
function closeSidebar(restoreFocus=true){
    const wasOpen=document.body.classList.contains("sidebar-open");
    document.body.classList.remove("sidebar-open");sidebarOverlay.hidden=true;
    document.querySelector(".main").inert=false;sidebar.inert=mobile.matches;
    openSidebarButton.setAttribute("aria-expanded","false");
    if(wasOpen&&restoreFocus&&mobile.matches)openSidebarButton.focus();
}
mobile.addEventListener("change",()=>closeSidebar(false));closeSidebar(false);
openSidebarButton.addEventListener("click",openSidebar);
closeSidebarButton.addEventListener("click",()=>closeSidebar());
sidebarOverlay.addEventListener("click",()=>closeSidebar());
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("sidebar-open"))closeSidebar();});
chatForm.addEventListener("submit",e=>{e.preventDefault();sendMessage();});
userInput.addEventListener("input",updateInput);
userInput.addEventListener("keydown",e=>{
    if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();sendMessage();}
});
chatMessages.addEventListener("click",e=>{
    const suggestion=e.target.closest(".suggestion");
    if(suggestion&&!isLoading){userInput.value=suggestion.dataset.question||suggestion.textContent.trim();updateInput();sendMessage();}
});
historySearch.addEventListener("input",renderHistory);newChat.addEventListener("click",startNewChat);
async function initialize(){
    setLoading(true);
    try{await Promise.all([checkStatus(),loadConversations()]);}
    finally{setLoading(false);}
}
initialize();
