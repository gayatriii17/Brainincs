const $ = (id) => document.getElementById(id);
let topic = "Python", difficulty = "easy", quiz = [], index = 0, score = 0, streak = 0, timer = 20, timerId = null, answered = false, wrongSkills = [], answerLog = [];
function go(id){document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===id));window.scrollTo({top:0,behavior:"smooth"});}
$("startBtn").onclick=()=>go("setup");
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));
document.querySelectorAll(".topic").forEach(b=>b.onclick=()=>{document.querySelectorAll(".topic").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");topic=b.dataset.topic;$("customTopic").value="";});
$("customTopic").addEventListener("input",()=>{if($("customTopic").value.trim())document.querySelectorAll(".topic").forEach(x=>x.classList.remove("selected"));});
document.querySelectorAll(".level").forEach(b=>b.onclick=()=>{document.querySelectorAll(".level").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");difficulty=b.dataset.level;});
$("generateBtn").onclick=generate;
async function generate(){
 const name=$("player").value.trim();const chosen=$("customTopic").value.trim()||topic;
 if(!name){$("setupError").textContent="Enter your pilot name first.";return;}
 $("setupError").textContent="";$("generateBtn").disabled=true;$("generateBtn").textContent="GEMINI IS BUILDING YOUR QUIZ...";
 try{
  const r=await fetch("/api/generate-quiz",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({topic:chosen,difficulty,count:8,focus:$("focus").value.trim()})});
  const data=await r.json();if(!r.ok)throw new Error(data.error||"Quiz generation failed.");
  quiz=data.questions;topic=chosen;index=0;score=0;streak=0;wrongSkills=[];answerLog=[];go("quiz");renderQuestion();
 }catch(e){$("setupError").textContent=e.message;}
 finally{$("generateBtn").disabled=false;$("generateBtn").textContent="GENERATE MY MISSION ✦";}
}
function renderQuestion(){
 clearInterval(timerId);answered=false;timer=20;const q=quiz[index];
 $("score").textContent=score;$("streak").textContent=streak;$("timer").textContent=timer;
 $("qCount").textContent=`QUESTION ${String(index+1).padStart(2,"0")} / ${String(quiz.length).padStart(2,"0")}`;
 $("qSkill").textContent=(q.skill||"CORE SKILLS").toUpperCase();$("question").textContent=q.question;
 $("progress").style.width=`${index/quiz.length*100}%`;$("hint").classList.add("hidden");$("hint").textContent="";$("hintBtn").disabled=false;
 $("feedback").classList.add("hidden");$("nextBtn").classList.add("hidden");
 $("options").innerHTML="";
 q.options.forEach((opt,i)=>{const b=document.createElement("button");b.className="option";const letter=document.createElement("span");letter.className="letter";letter.textContent=String.fromCharCode(65+i);const text=document.createElement("span");text.textContent=opt;b.append(letter,text);b.onclick=()=>choose(i);$("options").append(b);});
 timerId=setInterval(()=>{timer--;$("timer").textContent=timer;if(timer<=0){clearInterval(timerId);choose(-1);}},1000);
}
$("hintBtn").onclick=()=>{const q=quiz[index];$("hint").textContent="💡 "+q.hint;$("hint").classList.remove("hidden");$("hintBtn").disabled=true;};
function choose(choice){
 if(answered)return;answered=true;clearInterval(timerId);const q=quiz[index],correct=choice===q.answerIndex;
 if(correct){score++;streak++;}else{streak=0;wrongSkills.push(q.skill||"Core concepts");}
 answerLog.push({skill:q.skill||"Core concepts",correct});
 [...$("options").children].forEach((b,i)=>{b.disabled=true;if(i===q.answerIndex)b.classList.add("correct");if(i===choice&&!correct)b.classList.add("wrong");});
 $("score").textContent=score;$("streak").textContent=streak;
 $("feedback").textContent=`${correct?"✦ CORRECT! +1 POINT":"✦ NOT QUITE — KEEP GOING"}\n${q.explanation}`;$("feedback").classList.remove("hidden");
 $("progress").style.width=`${(index+1)/quiz.length*100}%`;
 $("nextBtn").textContent=index===quiz.length-1?"VIEW MISSION REPORT →":"NEXT SECTOR →";$("nextBtn").classList.remove("hidden");
}
$("nextBtn").onclick=()=>{if(!answered)return;index++;if(index>=quiz.length)finish();else renderQuestion();};
async function finish(){
 clearInterval(timerId);go("result");$("finalScore").textContent=`${score}/${quiz.length}`;
 const pct=Math.round(score/quiz.length*100);$("resultTitle").textContent=pct>=80?"GALACTIC GENIUS!":pct>=50?"MISSION COMPLETE!":"KEEP EXPLORING!";
 $("resultStats").innerHTML=`<div class="stat">🎯 ${pct}% accuracy</div><div class="stat">🔥 Best streak: ${Math.max(0,...answerLog.map((_,i)=>{let n=0;for(let j=i;j>=0&&answerLog[j].correct;j--)n++;return n;}))}</div><div class="stat">🧩 ${new Set(wrongSkills).size} skills to revisit</div>`;
 $("coach").textContent="Gemini is analysing your answers...";
 try{const r=await fetch("/api/coach",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({topic,score,total:quiz.length,weakSkills:[...new Set(wrongSkills)]})});const d=await r.json();if(!r.ok)throw new Error(d.error);$("coach").textContent=d.coach;}
 catch(e){$("coach").textContent=`You scored ${score}/${quiz.length}. Review ${[...new Set(wrongSkills)].join(", ")||"the concepts you found challenging"} and try another mission.`;}
}
$("retryBtn").onclick=()=>{index=0;score=0;streak=0;wrongSkills=[];answerLog=[];go("quiz");renderQuestion();};
$("newTopicBtn").onclick=()=>go("setup");
