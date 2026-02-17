const scene = document.getElementById("scene");
const ui = document.getElementById("ui");

let state = "overworld";

let player = {
    hp: 30,
    maxHp: 30,
    stamina: 10,
    maxStamina: 10,
    food: 5,
    firewood: 2,
    progress: 0,
    level: 0,
    maxLevel: 10,
    exp: 0,
    day: 1,
    hour: 6,
    techniques:["Slash"]
};

let enemy = null;
let waitingForOpponent = false;

const enemies = [
    {name:"Wolf", hp:12, dmg:3, xp:1},
    {name:"Bandit", hp:16, dmg:4, xp:2},
    {name:"Bear", hp:24, dmg:6, xp:4}
];

const techniques = {
    Slash:{ dmg:[3,5], text:"You quickly slash your foe", icon:"assets/icons/slash.png", stamina:0 },
    Stab:{ dmg:[4,7], text:"You lunge forward in a stab", icon:"assets/icons/stab.png", stamina:3 },
    Charge:{ dmg:[6,10], text:"You charge your enemy head on", icon:"assets/icons/charge.png", stamina:5 },
    Deflect:{ block:3, text:"You deflect the incoming attack", icon:"assets/icons/deflect.png", stamina:4 },
    Parry:{ counter:5, text:"You parry effortlessly", icon:"assets/icons/parry.png", stamina:3 }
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
    const staminaPercent = Math.round((player.stamina / player.maxStamina) * 100);
    const hpPercent = Math.round((player.hp / player.maxHp) * 100);
    return `
    <div id="stats">
        <div class="stats-text">
            Day ${player.day} | Food ${player.food} | Firewood ${player.firewood} | Distance ${player.progress}/10
        </div>
        <div class="health-row">
            <div class="health-label">Health ${player.hp}/${player.maxHp}</div>
            <div class="health-bar" aria-label="Health">
                <div class="health-bar__fill" style="width:${hpPercent}%"></div>
            </div>
        </div>
        <div class="stat-row">
            <div class="stat-label">Stamina ${player.stamina}/${player.maxStamina}</div>
            <div class="stamina-bar" aria-label="Stamina">
                <div class="stamina-bar__fill" style="width:${staminaPercent}%"></div>
            </div>
        </div>
        <div class="level-row">
            <div class="level-label">Level ${player.level}/${player.maxLevel}</div>
            <div class="level-bar" aria-label="Level progress">
                <div class="level-bar__fill" style="width:${levelPercent}%"></div>
            </div>
        </div>
    </div>`;
}

/* central baggrundsstyring med scenes */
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
        ? `<button onclick="gatherFood()">Forage</button>`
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
    player.stamina = player.maxStamina;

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
        const dayEnded = advanceTime();
        scene.innerHTML=`<div class="event-text">You find wild game and gather food.</div><div class="button-container"><button onclick="${dayEnded ? "nextDay()" : "overworld()"}">${ dayEnded ? "Next day" : "Continue"}</button></div>`;
        ui.innerHTML=updateStats();
    } else startCombat();
}

function gatherFood(){
    setScene("forest");
    const firewoodGain = rand(1,3);
    const foodGain = rand(0,2);
    player.firewood+=firewoodGain;
    player.food+=foodGain;
    
    let gatherText = "You gather some";
    if(foodGain > 0) gatherText += " berries";
    if(firewoodGain > 0) gatherText += `${foodGain > 0 ? " and" : ""} firewood`;
    let gains = [];
    if(firewoodGain > 0) gains.push(`+${firewoodGain} firewood`);
    if(foodGain > 0) gains.push(`+${foodGain} food`);
    
    gatherText += gains.length > 0 ? ` (${gains.join(", ")}).` : " but found nothing.";
    const dayEnded = advanceTime();
    scene.innerHTML = `<div class="event-text">${gatherText}</div><div class="button-container"><button onclick="${dayEnded ? "nextDay()" : "overworld()"}">${ dayEnded ? "Next day" : "Continue"}</button></div>`;
    ui.innerHTML=updateStats();
}

function train(){
    setScene("forest");

    const gain = rand(1,3);
    player.level = Math.min(player.maxLevel, player.level + gain);
    
    let message = `You train your body and blade (+${gain} level).`;
    
    if(player.techniques.length<5 && Math.random()<0.5){
        const newTech=["Slash","Stab","Charge","Deflect","Parry"]
            .find(t=>!player.techniques.includes(t));
        if(newTech){
            player.techniques.push(newTech);
            message += ` You also learn: ${newTech}!`;
        }
    }
    
    const dayEnded = advanceTime();
    scene.innerHTML=`<div class="event-text">${message}</div><div class="button-container"><button onclick="${dayEnded ? "nextDay()" : "overworld()"}">${ dayEnded ? "Next day" : "Continue"}</button></div>`;
    ui.innerHTML=updateStats();
}

function journey(){
    setScene("forest");

    if(Math.random()<0.6){
        const progressGain = isDaytime() ? 3 : 1;
        player.progress+=progressGain;
        const dayEnded = advanceTime();
        scene.innerHTML=`<div class="event-text">You make your way deeper into the forest (+${progressGain} progress).</div><div class="button-container"><button onclick="${dayEnded ? "nextDay()" : "overworld()"}">${ dayEnded ? "Next day" : "Continue"}</button></div>`;
        ui.innerHTML=updateStats();
    } else startCombat();
}

function rest(){
    if(player.firewood <= 0){
        scene.innerHTML="<div class='event-text'>I should gather some firewood before sitting down</div><div class='button-container'><button onclick='overworld()'>Back</button></div>";
        ui.innerHTML=updateStats();
        return;
    }
    
    setScene("camp");

    player.firewood--;
    const heal = 5;
    player.hp = Math.min(player.maxHp, player.hp + heal);
    player.stamina = player.maxStamina;

    const dayEnded = advanceTime();
    scene.innerHTML=`
        <div class="event-text">
            You rest by the campfire.<br>
            You regain ${heal} HP and restore stamina.
        </div>
        <div class="button-container"><button onclick="${dayEnded ? "nextDay()" : "overworld()"}">${ dayEnded ? "Next day" : "Continue"}</button></div>`;

    /* heal flash */
    scene.classList.add("healFlash");
    setTimeout(()=>scene.classList.remove("healFlash"),600);

    ui.innerHTML=updateStats();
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
        <div class="enemy">${enemy.name}</div>
        <div>${text}</div>
    </div>`;

    let skillsHtml = "";
    if(!waitingForOpponent){
        skillsHtml = `<div class="skills">`;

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
    }
    ui.innerHTML = updateStats() + skillsHtml;
}

function useTech(i){
    if(state!=="combat") return;
    if(waitingForOpponent) return;

    const name=player.techniques[i];
    if(!name) return;

    const t=techniques[name];
    
    if(player.stamina < t.stamina){
        renderCombat("Not enough stamina!");
        return;
    }
    
    player.stamina -= t.stamina;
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
        player.level = Math.min(player.maxLevel, player.level + enemy.xp);
        const dayEnded = advanceTime();
        scene.innerHTML=`<div class="event-text">You succeed in slaying the ${enemy.name}. You find supplies and gain ${enemy.xp} XP.</div><div class="button-container"><button onclick="${dayEnded ? "nextDay()" : "overworld()"}">${ dayEnded ? "Next day" : "Continue"}</button></div>`;
        ui.innerHTML=updateStats();
        return;
    }

    // Show player's attack
    renderCombat(msg);

    // Set flag to prevent new attacks
    waitingForOpponent = true;

    // After 1.5 seconds, show enemy's counterattack
    setTimeout(() => {
        let enemyDmg=enemy.dmg;
        if(t.block) enemyDmg=Math.max(0,enemyDmg-t.block);
        if(name==="Parry" && Math.random()<0.5) enemyDmg=0;

        player.hp-=enemyDmg;
        msg+=` The enemy hits you for ${enemyDmg} damage.`;

        if(player.hp<=0){ gameOver("You fall to the ground for the last time..."); return; }

        /* damage flash */
        scene.classList.add("damageFlash");
        setTimeout(()=>scene.classList.remove("damageFlash"),600);

        renderCombat(msg);

        // Allow new attacks again
        waitingForOpponent = false;
    }, 800);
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
