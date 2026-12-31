const heroSelect = document.querySelector("#hero");
const enemySelect = document.querySelector("#enemy-hero");
const itemsBox = document.querySelector("#items");
const previewWindow = document.querySelector("#preview-window");
let userBuild = [];
const STAT_DISPLAY = {
  // Vitality
  hp:           { label: "Health", group: "Vitality" },
  hpRegen:      { label: "Health Regen", unit: "/s", group: "Vitality" },
  //Resistances
  bulletResist: { label: "Bullet Resist", pct: true, group: "Resistances" },
  spiritResist: { label: "Spirit Resist", pct: true, group: "Resistances" },
  debuffResistance: { label: "Debuff Resist", pct: true, group: "Resistances" },
  // Weapon
  bulletDmg:    { label: "Bullet Damage", group: "Weapon" },
  bulletPerSec: { label: "Bullets / sec", group: "Weapon" },
  ammo:         { label: "Ammo", group: "Weapon" },
  weaponPct:    { label: "Weapon Damage Bonus", pct: true, group: "Weapon" },
  lightMelee:   { label: "Light Melee", group: "Weapon" },
  heavyMelee:   { label: "Heavy Melee", group: "Weapon" },
  // Spirit
  spirit:       { label: "Spirit Power", group: "Spirit" },
  cooldownReduction: { label: "Ability Cooldown", pct:true, group: "Spirit" },
  abilityDuration: { label: "Ability Duration", pct:true, group: "Spirit" },
  abilityRange: { label: "Ability Range", pct:true, group: "Spirit" },
  abilityCharge: { label: "Bonus Charges", group: "Spirit" },
  spiritLifesteal: { label: "Spirit Lifesteal", pct:true, group: "Spirit" },
  // Movement
  moveSpeed:    { label: "Move Speed", unit: " m/s", group: "Movement" },
  sprintSpeed:  { label: "Sprint Speed", unit: " m/s", group: "Movement" },
  dashSpeed:    { label: "Dash Speed", unit: " m/s", group: "Movement" },
  // Progress
  boons:        { label: "Level", group: "Progress" },
  souls:        { label: "Souls", group: "Progress" },
};
const INVEST_SHOPS = [
  { cat: "Weapon",   table: WEAPON_SHOP_INVEST_BONUS,   pct: true,  label: "Weapon Damage" },
  { cat: "Spirit",   table: SPIRIT_SHOP_INVEST_BONUS,   pct: false, label: "Spirit Power" },
  { cat: "Vitality", table: VITALITY_SHOP_INVEST_BONUS, pct: true,  label: "Base Health" },
];

for (const key in roster) {
  heroSelect.add(new Option(roster[key].name, key));
  enemySelect.add(new Option(roster[key].name, key));
}
const sortedItemKeys = Object.keys(SHOP_ITEMS).sort((a, b) => SHOP_ITEMS[a].name.localeCompare(SHOP_ITEMS[b].name));
function createItemSlots(box) {
    const selects = [];
    for (let i = 0; i < 12; i++) {
        const sel = document.createElement("select");
        sel.add(new Option("- Select item -", ""));
        sel.addEventListener("change", update);
        
        for (const cat of ITEM_CATEGORIES) {
            for (const tier of ITEM_TIERS) {
                const group = document.createElement("optgroup");
                group.label = cat + "-" + tier;
                const colors = ITEM_COLORS[cat][tier];
                for (const key of sortedItemKeys.filter(k => SHOP_ITEMS[k].category === cat && SHOP_ITEMS[k].cost === tier)) {
                    const opt = new Option(SHOP_ITEMS[key].name, key);
                    opt.title = SHOP_ITEMS[key].passiveEffect ?? "";
                    opt.style.backgroundColor = colors.bg;
                    opt.style.color = colors.text;
                    group.appendChild(opt);
                }
                sel.appendChild(group);
            }
        }
        box.appendChild(sel);          
        selects.push(sel);
        
    }
        return selects;     
}                                   

const enemySelects = createItemSlots(document.querySelector("#enemy-items"));

function itemSearchText(key) {
  const item = SHOP_ITEMS[key];
  const stats = Object.keys(item)
    .filter(k => k.startsWith("bonus") && item[k] !== 0)
    .map(k => STAT_LABELS[k] ?? k);
  return [item.name, ...(ITEM_KEYWORDS[key] ?? []), ...stats, item.passiveEffect ?? ""].join(" ").toLowerCase();
}
function positionPreview(e) {
    let left = e.clientX + 15;
    let top = e.clientY + 15;
    if (top + previewWindow.offsetHeight > window.innerHeight) {
      top = e.clientY - previewWindow.offsetHeight - 15;
    }
    if (left + previewWindow.offsetWidth > window.innerWidth) {
      left = e.clientX - previewWindow.offsetWidth - 15;
    }
    previewWindow.style.left = left + "px";
    previewWindow.style.top = top + "px";
}
function showItemPreview(key, remove = false) {
  const hero = roster[heroSelect.value];
  if (!hero) return;
  const build = userBuild;
  const previewData = remove ? previewItemRemoval(hero, build, key) : previewItemStats(hero, build, key);
  const previewText = Object.keys(previewData)
    .map(k => `${STAT_DISPLAY[k].label}: ${formatStat(k, previewData[k])}`);
  const hoverItemText = itemTooltip(key).replaceAll("\n", "<br>");
  const actionText = remove ? "(if removed)" : "(if added)";
  previewWindow.innerHTML = `<strong>${SHOP_ITEMS[key].name}</strong> ${actionText}<br>${hoverItemText}<hr>` + previewText.join("<br>");
  previewWindow.style.display = "block";
}

const shopBox = document.querySelector("#shop");
const shopTiles = [];   

for (const cat of ITEM_CATEGORIES) {
    for (const tier of ITEM_TIERS) {
        const heading = document.createElement("h3");
        heading.textContent = cat + " - " + tier;
        shopBox.appendChild(heading);

        const row = document.createElement("div");
        row.className = "shop-row";
        const colors = ITEM_COLORS[cat][tier];

        for (const key of sortedItemKeys.filter(k => SHOP_ITEMS[k].category === cat && SHOP_ITEMS[k].cost === tier)) {
            const img = document.createElement("img");
            img.src = ITEM_IMAGE_ROOT + ITEM_IMAGES[key];
            img.className = "shop-tile";
            img.dataset.search = itemSearchText(key);
            shopTiles.push(img);
            img.style.backgroundColor = colors.bg;
            img.addEventListener("click", () => addItem(key));
            img.addEventListener("mouseenter", () => showItemPreview(key));
            img.addEventListener("mouseleave", () => previewWindow.style.display = "none");
            img.addEventListener("mousemove", positionPreview);
            row.appendChild(img);
        }
        shopBox.appendChild(row);
    }
}
const searchBox = document.querySelector("#shop-search");

searchBox.addEventListener("input", () => {
  const words = searchBox.value.toLowerCase().trim().split(" ");
  shopTiles.forEach(img => {
    const matches = words.every(w => img.dataset.search.includes(w));
    img.style.display = matches ? "" : "none";
  });
});
const abilitiesBox = document.querySelector("#abilities");
const abilityUI = [];

for (let slot = 0; slot < 4; slot++) {
  const box = document.createElement("div");
  box.className = "ability";
  box.innerHTML = `
    <h3 class="ab-name"></h3>
    <select class="ab-tier"></select>
    <p class="ab-desc"></p>
    <div class="ab-stats"></div>
    <ul class="ab-upgrades"></ul>`;

  const tier = box.querySelector(".ab-tier");
  AP_TIER_OPTIONS.forEach((label, i) => tier.add(new Option(label, i)));
  tier.addEventListener("change", update);

  abilitiesBox.appendChild(box);
  abilityUI.push({
    name:     box.querySelector(".ab-name"),
    tier:     tier,
    desc:     box.querySelector(".ab-desc"),
    stats:    box.querySelector(".ab-stats"),
    upgrades: box.querySelector(".ab-upgrades"),
  });
}
function renderBuild() {
  itemsBox.innerHTML = "";
  for (const key of userBuild) {
    const itemTile = document.createElement("div");
    itemTile.className = "build-tile";
    const itemName = document.createElement("div");
    itemName.textContent = SHOP_ITEMS[key].name;
    const img = document.createElement("img");
    img.src = ITEM_IMAGE_ROOT + ITEM_IMAGES[key];
    itemTile.appendChild(itemName);
    itemTile.appendChild(img);
    itemsBox.appendChild(itemTile);
    itemTile.addEventListener("mousemove", positionPreview);
    itemTile.addEventListener("mouseenter", () => showItemPreview(key, true));
    itemTile.addEventListener("mouseleave", () => previewWindow.style.display = "none");
    itemTile.addEventListener("click", () => {
      previewWindow.style.display = "none";
      removeItem(key);
    });
  }
}
function addItem(key) {
  // Guard clause: if the item is already in the build stop
  if (userBuild.includes(key)) return;
  // Guard clause: if the clicked item is a component of another item that is already in the build, stop
  if (userBuild.some(k => SHOP_ITEMS[k].buildsFrom.includes(key))) return;
  // Remove the component this item builds from from the current build if it exists
  const components = SHOP_ITEMS[key].buildsFrom;
  userBuild = userBuild.filter(k => !components.includes(k));  
  // Guard clause: if the build is full stop
  if (userBuild.length >= 12) return;
  userBuild.push(key);
  renderBuild();
  update();
}
function removeItem(key) {
  userBuild = userBuild.filter(k => k !== key);
  renderBuild();
  update();
}
function formatStat(key, value) {
  const d = STAT_DISPLAY[key];
  const n = d.pct ? round2(value * 100) + "%" : round2(value);
  return n + (d.unit ?? "");
}
function colorSelect(sel){
    const key = sel.value;
    const item = SHOP_ITEMS[key];
    sel.title = itemTooltip(sel.value);
    const colors = item ? ITEM_COLORS[item.category]?.[item.cost] : null;
    if (colors) {
        sel.style.backgroundColor = colors.bg;
        sel.style.color = colors.text;
    } else {
        sel.style.backgroundColor = "";
        sel.style.color = "";
    }    
}
function itemTooltip(key) {
  const item = SHOP_ITEMS[key];
  if (!item) return "";

  const stats = Object.keys(item)
    .filter(k => k.startsWith("bonus") && item[k] !== 0)
    .map(k => {
      const label = STAT_LABELS[k] ?? " " + k;
      const v = label.startsWith("%") ? round2(item[k] * 100) : item[k];
      return "+" + v + label;
    })
    .join("\n");

  return [item.passiveEffect, stats].filter(Boolean).join("\n\n");
}
function compareStats(statsBefore, statsAfter) {
  const statDiff = {};
  for (const stat in statsAfter) {
      const change = round2(statsAfter[stat] - statsBefore[stat]);
      if (change !== 0) {
          statDiff[stat] = change;
      }
  }
  return statDiff;
}
function previewItemRemoval(hero, currentBuild, itemKey) {
  const statsBefore = buildStats(hero, currentBuild);
  const statsAfter = buildStats(hero, currentBuild.filter(k => k !== itemKey));
  return compareStats(statsBefore, statsAfter); 
}
//-----------------------------------------------------------------------------------
function previewItemStats(hero, currentBuild, itemKey) {
    //Guard Clause: if the item is already in the current build, return an empty object.
    if (currentBuild.includes(itemKey)) {
        return {};
    }
    //-----------------------------------------------------------------------------------
    const statsBefore = buildStats(hero, currentBuild);
    const statsAfter = buildStats(hero, [...currentBuild, itemKey]);
    return compareStats(statsBefore, statsAfter);
}
//-----------------------------------------------------------------------------------
function update() {
    const hero = roster[heroSelect.value];  
    if (!hero) return;     
    const build = userBuild;

    const base = buildStats(hero, []);
    const cur  = buildStats(hero, build);
    const procsMin = {};
    const procsMax = {};
    for (const key of build) {
      procsMin[key] = 1;
      procsMax[key] = SHOP_ITEMS[key].procMaxStacks;
    }
    const curProcMin = buildStats(hero, build, procsMin);
    const curProcMax = buildStats(hero, build, procsMax);

    const keys = Object.keys(STAT_DISPLAY);
    const procByItem = {};
    for (const key of build) {
        procByItem[key] = buildStats(hero, build, {[key]: SHOP_ITEMS[key].procMaxStacks});
    }
    const rows = keys.map((k, i) => {
        const group = STAT_DISPLAY[k].group;
        const prevGroup = STAT_DISPLAY[keys[i -1]]?.group;
        const procCell = curProcMin[k] === curProcMax[k]
          ? formatStat(k, curProcMin[k])
          : `${formatStat(k, curProcMin[k])} - ${formatStat(k, curProcMax[k])}`;
        const sources = build
        .filter(key => procByItem[key][k] !== cur[k])
        .map(key => `<span class="proc-${SHOP_ITEMS[key].category.toLowerCase()}">${SHOP_ITEMS[key].name}</span>`)
        .join(", ");
        const header = group !== prevGroup
            ? `<tr><th colspan="5" class="group-header">${group}</th></tr>`
        : "";
      return header + `<tr><td>${STAT_DISPLAY[k].label}</td><td>${formatStat(k, base[k])}</td><td>${formatStat(k, cur[k])}</td><td>${formatStat(k, cur[k] - base[k])}</td><td>${procCell}${sources ? "<br>" + sources : ""}</td></tr>`;
    });

    const b = buildBonuses(build)
    const investRows = INVEST_SHOPS.map(shop => {
    const souls = b.categorySouls[shop.cat];
    const bonus =  findShopInvestmentBonus(souls,shop.table);
    const fmt = v => shop.pct ? round2(v * 100) + "%" : "+" + v;
    const shown = fmt(bonus);

    const i = SOUL_SHOP_INVEST_THRESHOLD.findIndex(t => t > souls);
    const next = i === -1 ? "Maxed" : `${SOUL_SHOP_INVEST_THRESHOLD[i] - souls} more → ${fmt(shop.table[i])}`;
        return `<tr><td>${shop.cat}</td><td>${souls}</td><td>${shown} ${shop.label}</td><td>${next}</td></tr>`;
    });
        document.querySelector("#stats").innerHTML =
        "<tr><th>Stat</th><th>Base</th><th>Build</th><th>Change</th><th>Proc'd</th></tr>" + rows.join("");
        
        document.querySelector("#invest").innerHTML = 
        "<tr><th>Shop</th><th>Souls</th><th>Bonus</th><th>Next</th></tr>" + investRows.join("") +
        `<tr><th>Total</th><th>${b.cost}</th><th></th><th></th></tr>`;
    const heroKey = heroSelect.value;
    const kit = HERO_ABILITIES[heroKey] ?? {};
    const abilityKeys = Object.keys(kit);

    abilityUI.forEach((ui, slot) => {
        const abilityKey = abilityKeys[slot];
        if (!abilityKey) {                       
            ui.name.textContent = "No ability data";
            ui.desc.textContent = "";
            ui.stats.innerHTML = "";
            return;
        }

        const ability = kit[abilityKey];
        const tiers = Number(ui.tier.value);
        const r = abilityResult(ability, tiers, cur.spirit, b, cur.weaponPct);

        ui.name.textContent = ability.name;
        ui.desc.textContent = HERO_ABILITY_DESCRIPTIONS[heroKey]?.[abilityKey] ?? "";

        const all = { ...abilityAt(ability, tiers), ...r };
        ui.stats.innerHTML =  Object.keys(all)
            .filter(k => typeof all[k] === "number" && all[k] !== 0)
            .map(k => k + ": " + round2(all[k]))
            .join("<br>");
    });
    const enemy = roster[enemySelect.value];
    if (!enemy) return;
    const enemyBuild = enemySelects
        .map(sel => sel.value)
        .filter(v => v !== "");
    enemySelects.forEach(colorSelect);
    const eCur = buildStats(enemy, enemyBuild);
    const youVsEnemy = timeToKill(cur, hero, eCur);
    const enemyVsYou = timeToKill(eCur, enemy, cur);
    const ttkRow = (label, r) =>
      `<tr><td>${label}</td><td>${round2(r.dps)}</td><td>${round2(r.effectiveHP)}</td><td>${round2(r.ttk)}s</td></tr>`;

    document.querySelector("#ttk").innerHTML =
      "<tr><th>Matchup</th><th>DPS</th><th>Target Eff. HP</th><th>Time to Kill</th></tr>" +
      ttkRow("You → Enemy", youVsEnemy) +
      ttkRow("Enemy → You", enemyVsYou);
}
//---- Tabs ----
const tabs = document.querySelectorAll(".tab");
const tabPanels = document.querySelectorAll(".tab-panel");

tabs.forEach(tab => tab.addEventListener("click", () => {
    tabs.forEach(t => t.classList.remove("active"));
    tabPanels.forEach(p => p.classList.remove("active"));

    tab.classList.add("active");
    document.querySelector("#" + tab.dataset.target).classList.add("active");

}));
heroSelect.addEventListener("change", update);
enemySelect.addEventListener("change",update);
update();


