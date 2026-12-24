"use strict";
(() => {
    const $ = id => document.getElementById(id);
    const params = new URLSearchParams(location.search);
    function choose(select, value) {
        if ([...select.options].some(o => o.value === value)) select.value = value;
    }
    function saveQuery(values) {
        const url = new URL(location);
        for (const [k,v] of Object.entries(values)) {
            if (v) url.searchParams.set(k,v);
            else url.searchParams.delete(k);
        }
        history.replaceState(null,"",url);
    }
    async function copy(btn, text) {
        const old = btn.textContent;
        try {
            await navigator.clipboard.writeText(text);
            btn.textContent = "Copied ✓";
            setTimeout(()=>btn.textContent=old,1600);
        } catch {
            window.prompt("Copy this text",text);
        }
    }
    function commands(node) {
        for (const code of node.querySelectorAll("code")) {
            if (!code.textContent.startsWith("!")) continue;
            const btn = document.createElement("button");
            btn.className="copy";
            btn.textContent="Copy";
            btn.onclick=()=>copy(btn,code.textContent);
            code.after(btn);
        }
    }
    commands(document);
    const title = s => s[0].toUpperCase()+s.slice(1);
    if ($("planner")) {
        const job=$("job"), path=$("path"), steps=$("steps"), panel=$("milestone");
        $("planner").hidden=false;
        let level = Math.max(1,Math.min(20,parseInt(params.get("level"),10)||1));
        for (const key of Object.keys(levelData)) job.add(new Option(title(key),key));
        choose(job,"wizard");
        choose(job,params.get("class"));
        const build=$("build"), fighter=$("extraFighter"), focus=$("focus");
        const scores={str:10,dex:14,con:14,int:16,wis:12,cha:10};
        for (const id of ["ancestry","backgrounds"]) {
            for(const item of buildOptions[id]) $(id).add(new Option(item,item));
            choose($(id),params.get(id)||(id==="ancestry"?"Human":"Sage"));
        }
        for (const [id,n] of Object.entries(scores)) {
            const label=document.createElement("label");
            label.textContent=id.toUpperCase();
            const select=document.createElement("select");
            select.id=id;
            for(let v=3;v<=20;v++) select.add(new Option(v,v));
            choose(select,String(n));
            choose(select,params.get(id));
            label.append(select);
            $("scores").append(label);
        }
        choose(fighter,params.get("extraFighter"));
        build.open=params.has("focus");
        build.onchange=()=>render();
        build.ontoggle=()=>render();
        function wizardPreview(){
            const ids=["ancestry","backgrounds","extraFighter","focus",...Object.keys(scores)];
            build.hidden=job.value!=="wizard";
            if(build.hidden || !build.open) {
                saveQuery(Object.fromEntries(ids.map(id=>[id,""])));
                return;
            }
            const mod=id=>Math.floor((Number($(id).value)-10)/2);
            const old=focus.value||params.get("focus")||"chill-touch";
            focus.replaceChildren();
            for (const [key,name,tier] of buildOptions.wizard) {
                if(tier==="Cantrip"||Number(tier.slice(-1))<=Math.ceil(level/2))focus.add(new Option(name+" · "+tier,key));
            }
            choose(focus,old);
            $("lookup").href="spells.html#wizard-"+focus.value;
            const eligible=+$("int").value>=13 && Math.max(+$("dex").value,+$("str").value)>=13;
            for(const opt of fighter.options) opt.disabled=+opt.value>0 && (!eligible || level+(+opt.value)>20);
            if(fighter.selectedOptions[0].disabled) fighter.value="0";
            const extra=Number(fighter.value), total=level+extra;
            const bonus=2+Math.floor((total-1)/4), attack=bonus+mod("int");
            const hp=6+mod("con")+(level-1)*Math.max(1,4+mod("con"))+extra*(6+mod("con"));
            const stats={"Total level":total,"Max HP":hp,"Unarmored AC":10+mod("dex"),"Spell DC":8+attack,
                "Spell attack":(attack>=0?"+":"")+attack,"Prepared":Math.max(1,level+mod("int"))};
            const comparison=extra?"Fighter adds Second Wind"+(extra===2?" and Action Surge":"")+
                ". A pure Wizard at level "+total+" would reach spell level "+Math.min(9,Math.ceil(total/2))+
                ". Your Wizard reaches spell level "+Math.min(9,Math.ceil(level/2))+".":"";
            $("preview").innerHTML='<div class="stats">'+Object.entries(stats).map(([key,v])=>'<span>'+key+'<b>'+v+'</b></span>').join("")+
                '</div><p>'+(!eligible?"Adding Fighter requires Intelligence 13 and either Strength or Dexterity 13.":level===20?"At level 20 you have reached the character level cap.":comparison)+'</p>';
            saveQuery(Object.fromEntries(ids.map(id=>[id,$(id).value])));
        }
        function populate(initial) {
            path.replaceChildren(new Option("Base class","base"));
            for (const [id,[name]] of Object.entries(levelData[job.value].paths)) path.add(new Option(name,id));
            if (initial && job.value==="wizard") choose(path,"school-of-quiet-graves");
            if (initial) choose(path,params.get("path"));
        }
        populate(true);
        for (let n=1;n<=20;n++) {
            const btn=document.createElement("button");
            btn.textContent=n;
            btn.setAttribute("aria-label","Level "+n);
            btn.onclick=()=>{level=n; render()};
            steps.append(btn);
        }
        function render() {
            const {rows,paths}=levelData[job.value];
            const row=rows[level];
            const [name,unlocks]=paths[path.value]||[title(job.value),[]];
            for (const b of steps.children) {
                b.setAttribute("aria-pressed",Number(b.textContent)===level);
                b.classList.toggle("unlock",unlocks.some(u=>Number(u[0])===Number(b.textContent)));
            }
            const detail="classes/"+job.value+".html"+(path.value==="base"?"":"#"+path.value);
            const stats=row.map((v,i)=>[rows[0][i],v]).slice(3).filter(([,v])=>v && v!=="—" && v!=="-");
            const safe=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;");
            panel.innerHTML=`<div class="kicker">Level ${level} &nbsp; / &nbsp; Proficiency ${safe(row[1])}</div>
            <h3>${safe(title(job.value))}</h3><p>${row[2]==="—"?"No new base feature at this level.":safe(row[2])}</p>
            <div class="stats">${stats.map(([k,v])=>`<span>${safe(k)}${/^\d(st|nd|rd|th)$/.test(k)?" slots":""}<b>${safe(v)}</b></span>`).join("")}</div>
            ${unlocks.length?`<h3>${safe(name)}</h3><ol class="timeline">${unlocks.map(([n,feature,status])=>`<li class="${+n===level?'now':''}"><button data-level="${Number(n)}">Level ${safe(n)}</button><div><b>${safe(feature)}</b> · ${+n>level?"Upcoming":+n===level?"New":"Earlier"}<br>${safe(status)}</div></li>`).join("")}</ol>`:""}
            <a href="${detail}">Read full class rules →</a>`;
            wizardPreview();
            saveQuery({class:job.value,path:path.value,level});
        }
        panel.onclick=e=>{
            if(e.target.dataset.level) {
                level=Number(e.target.dataset.level);
                render();
                steps.children[level-1].focus();
                steps.scrollIntoView({block:"start"});
            }
        };
        job.onchange=()=>{populate(false);render()};
        path.onchange=render;
        $("share").onclick=()=>copy($("share"),location.href.split("#")[0]+"#planner");
        render();
    }
    if ($("browse")) {
        const filters=$("browse"), caster=$("caster"),school=$("school"),rank=$("rank"),q=$("query");
        filters.hidden=false;
        const rows=[...document.querySelectorAll(".spell-list tr[id]")].map(tr=>{
            const [name,info,notes]=tr.cells;
            const [tier,discipline]=info.firstChild.textContent.split(" · ");
            return {tr,tier,discipline,cls:tr.closest("section").id,id:name.querySelector("code").textContent,
                name:name.firstChild.textContent,text:[name,info,notes].map(x=>x.textContent).join(" ").toLowerCase()};
        });
        for(const c of new Set(rows.map(r=>r.cls))) caster.add(new Option(title(c),c));
        for(const d of [...new Set(rows.map(r=>r.discipline))].sort()) school.add(new Option(d,d));
        choose(caster,params.get("class"));
        choose(rank,params.get("rank"));
        choose(school,params.get("school"));
        q.value=params.get("q")||"";
        const results=$("matches");
        function render(){
            const query=q.value.trim().toLowerCase();
            saveQuery({q:q.value,class:caster.value,rank:rank.value,school:school.value});
            const matches=new Map();
            for(const r of rows) {
                if((caster.value && r.cls!==caster.value)||(rank.value && r.tier!==rank.value)||
                    (school.value && school.value!==r.discipline)||!r.text.includes(query)) continue;
                if(!matches.has(r.id)) matches.set(r.id,[]);
                matches.get(r.id).push(r);
            }
            $("count").textContent=matches.size+" of 169 spells"+(matches.size?"":" · Try a different class or clear the filters.");
            results.replaceChildren();
            if(!query&&!school.value&&!rank.value&&!caster.value)return;
            for(const group of [...matches.values()].sort((a,b)=>a[0].name.localeCompare(b[0].name))){
                const r=group[0],card=document.createElement("details");
                const heading=document.createElement("summary");
                heading.textContent=r.name+" · "+r.tier+" · "+r.discipline;
                const notes=r.tr.cells[2].cloneNode(true);
                notes.querySelectorAll("button").forEach(b=>b.remove());
                const body=document.createElement("div");
                body.append(...notes.childNodes);
                commands(body);
                card.append(heading,body);
                for(const member of group) {
                    const a=document.createElement("a");
                    a.href="#"+member.tr.id;
                    a.textContent=title(member.cls)+" ↗";
                    card.append(a);
                }
                results.append(card);
            }
        }
        filters.oninput=render;
        $("reset").onclick=()=>{q.value=caster.value=school.value=rank.value="";render();q.focus()};
        render();
    }
    document.querySelectorAll("table").forEach(table=>{
        if (table.closest(".table-scroll"))return;
        const box=document.createElement("div");
        box.className="table-scroll";
        table.before(box);
        box.append(table);
    });
    const target=$(location.hash.slice(1));
    if(target){
        for(let p=target.parentElement;p;p=p.parentElement) if(p.tagName==="DETAILS")p.open=true;
        requestAnimationFrame(()=>target.scrollIntoView({behavior:"instant"}));
    }
})();
