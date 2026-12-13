import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  onAuthStateChanged, signOut, updateProfile
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import {
  collection, doc, setDoc, getDocs, getDoc, deleteDoc,
  serverTimestamp, query, orderBy
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

const $ = id => document.getElementById(id);
const authScreen=$("authScreen"), appScreen=$("app"), authForm=$("authForm");
let authMode="login", currentUser=null, currentSubject="", currentSubjectId="", currentNoteText="", subjects=[], notes=[];
const API_ENDPOINT = ""; // Add your secure AI backend URL here after deploying it.

function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2800)}
function message(id,msg){$(id).textContent=msg}
function safeText(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

$("loginTab").onclick=()=>setAuthMode("login");
$("registerTab").onclick=()=>setAuthMode("register");
function setAuthMode(mode){authMode=mode;$("loginTab").classList.toggle("active",mode==="login");$("registerTab").classList.toggle("active",mode==="register");$("nameWrap").classList.toggle("hidden",mode!=="register");$("authSubmit").textContent=mode==="login"?"Log in":"Create account";$("password").autocomplete=mode==="login"?"current-password":"new-password";message("authMessage","")}
authForm.addEventListener("submit",async e=>{
  e.preventDefault();message("authMessage","");$("authSubmit").disabled=true;
  try{
    const email=$("email").value.trim(), password=$("password").value;
    if(authMode==="register"){
      const name=$("studentName").value.trim();
      if(!name) throw new Error("Please enter your name.");
      const cred=await createUserWithEmailAndPassword(auth,email,password);
      await updateProfile(cred.user,{displayName:name});
      await setDoc(doc(db,"users",cred.user.uid),{name,email,createdAt:serverTimestamp()});
    }else await signInWithEmailAndPassword(auth,email,password);
  }catch(err){message("authMessage",friendlyError(err))}
  finally{$("authSubmit").disabled=false}
});
function friendlyError(e){const code=e?.code||"";if(code.includes("email-already-in-use"))return "This email already has an account. Please log in.";if(code.includes("weak-password"))return "Choose a password with at least 6 characters.";if(code.includes("invalid-credential")||code.includes("wrong-password"))return "Email or password is incorrect.";if(code.includes("network-request-failed"))return "Network error. Check your internet connection.";return e?.message||"Something went wrong."}

onAuthStateChanged(auth,async user=>{
  currentUser=user;
  authScreen.classList.toggle("hidden",!!user);appScreen.classList.toggle("hidden",!user);
  if(user){$("userLabel").textContent=user.displayName||user.email;await loadData()}
});
$("logoutBtn").onclick=()=>signOut(auth);

document.querySelectorAll(".main-tab").forEach(btn=>btn.onclick=()=>switchView(btn.dataset.view));
function switchView(view){document.querySelectorAll(".main-tab").forEach(b=>b.classList.toggle("active",b.dataset.view===view));$("homeView").classList.toggle("hidden",view!=="homeView");$("libraryView").classList.toggle("hidden",view!=="libraryView")}

async function loadData(){
  try{
    const s=await getDocs(collection(db,"users",currentUser.uid,"subjects"));
    subjects=s.docs.map(d=>({id:d.id,...d.data()}));
    const n=await getDocs(collection(db,"users",currentUser.uid,"notes"));
    notes=n.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
    renderSubjects();renderNotes();
  }catch(e){toast("Could not load your data: "+friendlyError(e))}
}
function renderSubjects(){
  $("subjectsGrid").innerHTML=subjects.map(s=>`<article class="subject-card"><div class="subject-icon">▤</div><h3>${safeText(s.name)}</h3><p>${safeText(s.book||"Book not added")} · ${safeText(s.classLevel||"Class not set")}</p><button data-subject="${safeText(s.id)}">View saved notes →</button></article>`).join("");
  $("emptySubjects").classList.toggle("hidden",subjects.length>0);
  document.querySelectorAll("[data-subject]").forEach(b=>b.onclick=()=>{switchView("libraryView");renderNotes(b.dataset.subject)});
}
function renderNotes(subjectId=null){
  const list=subjectId?notes.filter(n=>n.subjectId===subjectId):notes;
  $("notesList").innerHTML=list.map(n=>`<article class="note-row"><div><h3>${safeText(n.title||"Study notes")}</h3><p>${safeText(n.subjectName||"Subject")} · ${safeText(n.book||"")}</p></div><button data-note="${safeText(n.id)}">Open notes</button></article>`).join("");
  $("emptyLibrary").classList.toggle("hidden",list.length>0);
  document.querySelectorAll("[data-note]").forEach(b=>b.onclick=()=>openNote(b.dataset.note));
}
async function openNote(id){
  const n=notes.find(x=>x.id===id);if(!n)return;
  currentNoteText=n.content||"";$("notesTitle").textContent=n.title||"Study notes";$("notesContent").textContent=currentNoteText;$("notesModal").classList.remove("hidden");
}
$("closeNotes").onclick=$("closeNotesBottom").onclick=()=>$("notesModal").classList.add("hidden");
$("downloadNotes").onclick=()=>{const blob=new Blob([currentNoteText],{type:"text/plain;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="study-notes.txt";a.click();URL.revokeObjectURL(a.href)};

function openSubjectModal(){$("subjectModal").classList.remove("hidden");showStep(1);$("subjectName").value="";$("bookName").value="";$("classLevel").value="";$("syllabusText").value="";$("syllabusFile").value="";message("fileStatus","");message("modalMessage","")}
$("addSubjectBtn").onclick=$("emptyAddBtn").onclick=openSubjectModal;
$("closeModal").onclick=()=>$("subjectModal").classList.add("hidden");
function showStep(n){$("stepOne").classList.toggle("hidden",n!==1);$("stepTwo").classList.toggle("hidden",n!==2);$("stepLabel").textContent=`STEP ${n} OF 2`;$("stepProgress").style.width=n===1?"50%":"100%"}
$("toStepTwo").onclick=()=>{if(!$("subjectName").value.trim()){message("modalMessage","Please enter a subject name.");return}currentSubject=$("subjectName").value.trim();showStep(2);message("modalMessage","")};
$("backToOne").onclick=()=>showStep(1);

$("syllabusFile").addEventListener("change",async()=>{
  const f=$("syllabusFile").files[0];if(!f)return;message("fileStatus","Reading file…");
  try{let text="";
    if(f.type==="text/plain"||f.name.toLowerCase().endsWith(".txt"))text=await f.text();
    else if(f.name.toLowerCase().endsWith(".docx")){
      if(!window.mammoth)throw new Error("Document reader did not load. Try pasting the syllabus.");
      const result=await window.mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()});text=result.value;
    }else if(f.type==="application/pdf"||f.name.toLowerCase().endsWith(".pdf")){
      const pdfjs=await import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs";
      const pdf=await pdfjs.getDocument({data:await f.arrayBuffer()}).promise;let pages=[];
      for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i);const c=await page.getTextContent();pages.push(c.items.map(x=>x.str).join(" "))}
      text=pages.join("\n");
      if(!text.trim())throw new Error("No selectable text found in this PDF. Please paste the text or upload a clear photo.");
    }else if(f.type.startsWith("image/")){
      if(!window.Tesseract)throw new Error("Photo reader did not load. Please paste the syllabus text.");
      const result=await window.Tesseract.recognize(f,"eng");text=result.data.text;
    }else throw new Error("Unsupported file. Use PDF, DOCX, TXT or an image.");
    if(!text.trim())throw new Error("No readable text found in that file.");
    $("syllabusText").value=($("syllabusText").value.trim()?$("syllabusText").value.trim()+"\n\n":"")+text.trim();
    message("fileStatus",`Text extracted from ${f.name}. Review it before generating.`);
  }catch(e){message("fileStatus",e.message||"Could not read this file.");}
});

$("generateBtn").onclick=async()=>{
  const book=$("bookName").value.trim(),classLevel=$("classLevel").value,syllabus=$("syllabusText").value.trim();
  if(!book){message("modalMessage","Please enter the book name.");return}
  if(!classLevel){message("modalMessage","Please select your class.");return}
  if(!syllabus){message("modalMessage","Please type, paste or upload your syllabus.");return}
  $("generateBtn").disabled=true;$("generateBtn").textContent="Saving…";
  try{
    if(!currentSubjectId) currentSubjectId=crypto.randomUUID();
    await setDoc(doc(db,"users",currentUser.uid,"subjects",currentSubjectId),{
      name:currentSubject, book, classLevel, syllabus, updatedAt:serverTimestamp()
    });
    if(!API_ENDPOINT){
      await loadData();
      $("subjectModal").classList.add("hidden");
      toast("Subject saved! Secure AI setup is the next step.");
      return;
    }
    $("generateBtn").textContent="Generating…";message("modalMessage","Your notes are being prepared.");
    const response=await fetch(API_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+await currentUser.getIdToken()},body:JSON.stringify({subject:currentSubject,book,classLevel,syllabus})});
    const data=await response.json();if(!response.ok)throw new Error(data.error||"AI generation failed.");
    const content=data.notes||data.text;if(!content)throw new Error("The AI returned an empty response.");
    const id=crypto.randomUUID();
    const record={title:`${currentSubject} — ${book}`,subjectId:currentSubjectId,subjectName:currentSubject,book,classLevel,content,createdAt:serverTimestamp()};
    await setDoc(doc(db,"users",currentUser.uid,"notes",id),record);
    notes.unshift({id,...record,createdAt:{seconds:Date.now()/1000}});
    $("subjectModal").classList.add("hidden");renderNotes();renderSubjects();currentNoteText=content;$("notesTitle").textContent=record.title;$("notesContent").textContent=content;$("notesModal").classList.remove("hidden");toast("Notes saved to your Library.");
  }catch(e){message("modalMessage",friendlyError(e))}
  finally{$("generateBtn").disabled=false;$("generateBtn").textContent="Generate notes"}
};

// PWA service worker registration (optional when served over HTTPS).
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
