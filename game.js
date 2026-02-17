const scene = document.getElementById("scene");
const ui = document.getElementById("ui");

let state = "overworld";

let player = {
    hp: 30,
    maxHp: 30,
    food: 5,
    progress: 0,
    level: 0,
    maxLevel: 10,
    day: 1,
    hour: 6,
    techniques:["Slash"]
};

let enemy = null;

const enemies = [
    {name:"Ulv", hp:12, dmg:3},
    {name:"Bandit", hp:16, dmg:4},
    {name:"Bjørn", hp:24, dmg:6}
];

const techniques = {
    Slash:{ dmg:[3,5], text:"Du hugger hurtigt.", icon:"assets/icons/slash.png" },
    Stab:{ dmg:[4,7], text:"Du stikker dybt.", icon:"assets/icons/stab.png" },
    Charge:{ dmg:[6,10], text:"Du stormer frem!", icon:"assets/icons/charge.png" },
    Deflect:{ block:3, text:"Du afleder slaget.", icon:"assets/icons/deflect.png" },
    Parry:{ counter:5, text:"Perfekt parering!", icon:"assets/icons/parry.png" }
};

function rand(min,max){ return Math.floor(Math.random()*(max-min+1))+min; }

function formatTime(hour){
    return `${hour.toString().padStart(2,"0")}:00`;
}

function isDaytime(){
    return player.hour >= 6 && player.hour < 20;
}

function advanceTime(){
    player.hour += 4;
    if(player.hour >= 24){
        player.hour -= 24;
        return true;
    }
    return false;
}

function updateStats(){
    const levelPercent = Math.round((player.level / player.maxLevel) * 100);
    return `
    <div id="stats">
        <div class="stats-text">
            Day ${player.day} | HP ${player.hp}/${player.maxHp}
            | Food ${player.food} | Distance ${player.progress}/10
        </div>
        <div class="level-row">
            <div class="level-label">Level ${player.level}/${player.maxLevel}</div>
            <div class="level-bar" aria-label="Level progress">
                <div class="level-bar__fill" style="width:${levelPercent}%"></div>
            </div>
        </div>
    </div>`;
}

/* 🔹 NY: central baggrundsstyring */
function setScene(bg){
    scene.classList.remove("forest","camp","daylight");
    scene.classList.add(bg);
    if(bg === "forest" && isDaytime()) scene.classList.add("daylight");
}

/* ---------- OVERWORLD ---------- */

function overworld(){
    state="overworld";
    setScene("forest");

    const gatherButton = isDaytime()
        ? `<button onclick="gatherFood()">Gather food</button>`
        : "";

    scene.innerHTML=`
    <div>
        <div class="clock">${formatTime(player.hour)}</div>
        The forrest envelops you....<br><br>
        How will you spend your remaining hours of sunlight?
        <div class="overworld-actions">
            <button onclick="hunt()">Hunt</button>
            ${gatherButton}
            <button onclick="train()">Train</button>
            <button onclick="journey()">Journey</button>
            <button onclick="rest()">Rest</button>
        </div>
    </div>`;

    ui.innerHTML=updateStats();
}

function nextDay(){
    player.day++;
    player.food--;
    player.hour = 6;

    if(player.food<0){
        player.hp--;
        alert("You starve and lose 1 HP.");
    }

    if(player.hp<=0){ gameOver("You succumb to the horrors of the forest."); return; }
    if(player.progress>=10){ gameOver("Final quest pending"); return; }

    overworld();
}

/* ---------- VALG ---------- */

function hunt(){
    setScene("forest");

    if(Math.random()<0.5){
        player.food+=2;
        scene.innerHTML="🍖 You find wild game and gather food.";
        const dayEnded = advanceTime();
        ui.innerHTML=updateStats()+`<button onclick="${dayEnded ? "nextDay()" : "overworld()"}">${dayEnded ? "Next day" : "Continue"}</button>`;
    } else startCombat();
}

function gatherFood(){
    setScene("forest");
    player.food+=1;
    scene.innerHTML="🧺 You gather roots and berries for later.";
    const dayEnded = advanceTime();
    ui.innerHTML=updateStats()+`<button onclick="${dayEnded ? "nextDay()" : "overworld()"}">${dayEnded ? "Next day" : "Continue"}</button>`;
}

function train(){
    setScene("forest");

    const gain = rand(1,3);
    player.level = Math.min(player.maxLevel, player.level + gain);
    scene.innerHTML=`You train your body and blade (+${gain} level).`;

    const dayEnded = advanceTime();
    ui.innerHTML=updateStats()+`<button onclick="${dayEnded ? "nextDay()" : "overworld()"}">${dayEnded ? "Next day" : "Continue"}</button>`;
}

function journey(){
    setScene("forest");

    if(Math.random()<0.6){
        const progressGain = isDaytime() ? 3 : 1;
        player.progress+=progressGain;

        if(player.techniques.length<5 && Math.random()<0.5){
            const newTech=["Slash","Stab","Charge","Deflect","Parry"]
                .find(t=>!player.techniques.includes(t));
            if(newTech){
                player.techniques.push(newTech);
                scene.innerHTML=`You learn the technique: ${newTech}!`;
            }
        } else {
            scene.innerHTML=`You make your way deeper into the forest (+${progressGain} progress).`;
        }

        const dayEnded = advanceTime();
        ui.innerHTML=updateStats()+`<button onclick="${dayEnded ? "nextDay()" : "overworld()"}">${dayEnded ? "Next day" : "Continue"}</button>`;
    } else startCombat();
}

function rest(){
    setScene("camp");

    const heal = 5;
    player.hp = Math.min(player.maxHp, player.hp + heal);

    scene.innerHTML=`
        <div>
            🔥 You rest by the campfire.<br>
            You regain ${heal} HP.
        </div>`;

    /* 💚 heal flash */
    scene.classList.add("healFlash");
    setTimeout(()=>scene.classList.remove("healFlash"),600);

    const dayEnded = advanceTime();
    ui.innerHTML=updateStats()+`<button onclick="${dayEnded ? "nextDay()" : "overworld()"}">${dayEnded ? "Next day" : "Continue"}</button>`;
}

/* ---------- COMBAT ---------- */

function startCombat(){
    state="combat";
    setScene("forest");

    enemy = JSON.parse(JSON.stringify(enemies[rand(0,enemies.length-1)]));
    enemy.maxHp = enemy.hp;
    renderCombat("An enemy appears!");
}

function renderCombat(text=""){
    setScene("forest");

    const hpPercent = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));

    scene.innerHTML=`
    <div>
        <div class="enemy-bar" aria-label="Enemy HP">
            <div class="enemy-bar__fill" style="width:${hpPercent}%"></div>
            <div class="enemy-bar__text">${enemy.name} ${enemy.hp}/${enemy.maxHp}</div>
        </div>
        <div class="enemy">🌲 ${enemy.name}</div>
        <div>${text}</div>
    </div>`;

    let skillsHtml = `<div class="skills">`;

    player.techniques.forEach((name,i)=>{
        const tech = techniques[name];
        skillsHtml += `
        <div class="skill">
            <img src="${tech.icon}">
            <div>${name}</div>
            <div class="key">${i+1}</div>
        </div>`;
    });

    skillsHtml += `</div>`;
    ui.innerHTML = updateStats() + skillsHtml;
}

function useTech(i){
    if(state!=="combat") return;

    const name=player.techniques[i];
    if(!name) return;

    const t=techniques[name];
    let msg=t.text+" ";

    if(t.dmg){
        const d=rand(...t.dmg);
        enemy.hp-=d;
        msg+=`You deal ${d} damage.`;
    }

    if(t.block) msg+="You reduce damage.";
    if(t.counter){
        enemy.hp-=t.counter;
        msg+=`You counterattack for ${t.counter} damage.`;
    }

    if(enemy.hp<=0){
        player.food++;
        scene.innerHTML=`You succeed in slaying ${enemy.name}. You find supplies.`;
        const dayEnded = advanceTime();
        ui.innerHTML=updateStats()+`<button onclick="${dayEnded ? "nextDay()" : "overworld()"}">${dayEnded ? "Next day" : "Continue"}</button>`;
        return;
    }

    let enemyDmg=enemy.dmg;
    if(t.block) enemyDmg=Math.max(0,enemyDmg-t.block);
    if(name==="Parry" && Math.random()<0.5) enemyDmg=0;

    player.hp-=enemyDmg;
    msg+=` The enemy hits you for ${enemyDmg} damage.`;

    if(player.hp<=0){ gameOver("You fall to the ground for the last time..."); return; }

    renderCombat(msg);
}

/* ---------- SYSTEM ---------- */

document.addEventListener("keydown",e=>{
    const n=parseInt(e.key);
    if(n>=1 && n<=5) useTech(n-1);
});

function gameOver(text){
    setScene("forest");
    scene.innerHTML="☠️ "+text;
    ui.innerHTML=`<button onclick="location.reload()">Begin anew</button>`;
}

overworld();
