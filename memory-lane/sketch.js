let dust = [];
let clusters = [];
let burst = [];
let stage = "opening";
let openCluster = null;
let closing = false;
let sound = null;

const $ = (id) => document.getElementById(id);

function setup() {
  createCanvas(windowWidth, windowHeight);
  for (let i = 0; i < 260; i++) {
    dust.push({ x: random(width), y: random(height), size: random(1, 2.5), seed: random(1000) });
  }
  clusters = MEMORIES.map((memory) => {
    const dots = [];
    for (let i = 0; i < 170; i++) {
    
      const angle = random(TWO_PI), r = abs(randomGaussian(0, 28));
      dots.push({ ox: cos(angle) * r, oy: sin(angle) * r, px: 0, py: 0,
                  size: random(1.5, 4), seed: random(1000) });
    }
    return { memory, dots, visited: false };
  });
  updateCount();
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function centreOf(c) { return { x: c.memory.x * width, y: c.memory.y * height }; }

function hoveredCluster() {
  if (stage !== "explore") return null;
  const reach = min(70, width * 0.11);
  return clusters.find((c) => {
    const p = centreOf(c);
    return dist(mouseX, mouseY, p.x, p.y) < reach;
  }) || null;
}

function draw() {
  background(5, 6, 10, 70);
  noStroke();

  for (const d of dust) {
    d.x = (d.x + map(noise(d.seed, frameCount * 0.003), 0, 1, -0.6, 0.6) + width) % width;
    d.y = (d.y + map(noise(d.seed + 50, frameCount * 0.003), 0, 1, -0.6, 0.6) + height) % height;
    fill(190, 195, 230, 70);
    circle(d.x, d.y, d.size);
  }
  if (stage !== "explore") return;

  const hover = hoveredCluster();
  const shrink = constrain(width / 1000, 0.55, 1);

  for (const c of clusters) {
    const centre = centreOf(c);
    const [r, g, b] = c.memory.color;
    const isHover = c === hover;

    if (isHover) {
      for (let s = 130; s > 20; s -= 18) { fill(r, g, b, 6); circle(centre.x, centre.y, s * shrink); }
    }

    for (const d of c.dots) {
      const wobbleX = map(noise(d.seed, frameCount * 0.008), 0, 1, -14, 14);
      const wobbleY = map(noise(d.seed + 9, frameCount * 0.008), 0, 1, -14, 14);
      const x = centre.x + d.ox * shrink + wobbleX;
      const y = centre.y + d.oy * shrink + wobbleY;

      let tx = 0, ty = 0;
      const away = dist(mouseX, mouseY, x, y);
      if (isHover && away < 60 && away > 0) {
        tx = ((x - mouseX) / away) * (60 - away);
        ty = ((y - mouseY) / away) * (60 - away);
      }
      d.px = lerp(d.px, tx, 0.1);
      d.py = lerp(d.py, ty, 0.1);

      fill(r, g, b, isHover ? 230 : c.visited ? 55 : 140);
      circle(x + d.px, y + d.py, d.size);
    }

    if (isHover) {
      fill(255); textAlign(CENTER); textFont("Georgia"); textSize(18);
      text(c.memory.title, centre.x, centre.y + 85 * shrink);
    }
  }
  checkHover(hover);

  for (const p of burst) {
    p.x += p.vx; p.y += p.vy; p.life -= 2;
    fill(p.color[0], p.color[1], p.color[2], p.life);
    circle(p.x, p.y, 3);
  }
  burst = burst.filter((p) => p.life > 0);
}

let waiting = null, waitTime = 0;

let justClosed = null;

function checkHover(hover) {
  if (openCluster) return;
  if (hover !== justClosed) justClosed = null;
  if (hover !== waiting) { waiting = hover; waitTime = millis(); }
  if (hover && hover !== justClosed && millis() - waitTime > 500) openMemory(hover);
}

window.addEventListener("mousedown", closeMemory);
window.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMemory(); });

function openMemory(c) {
  openCluster = c;
  const m = c.memory;
  $("picture").src = m.image;
  $("picture").alt = m.title;
  $("title").textContent = m.title;
  $("description").textContent = m.description;
  $("card").classList.add("show");
  scatter(c);
  sound = new Audio(m.sound);
  sound.loop = true;
  sound.play().catch(() => {});
}

function closeMemory() {
  if (!openCluster || closing) return;
  closing = true;
  justClosed = openCluster;
  sound.pause();
  openCluster.visited = true;
  scatter(openCluster);
  $("card").classList.remove("show");
  setTimeout(() => {
    openCluster = null;
    waiting = null;
    closing = false;
    updateCount();
  }, 800);
}

function scatter(c) {
  const p = centreOf(c);
  for (let i = 0; i < 200; i++) {
    const angle = random(TWO_PI), speed = random(1, 6);
    burst.push({ x: p.x, y: p.y, vx: cos(angle) * speed, vy: sin(angle) * speed,
    life: random(150, 255), color: c.memory.color });
  }
}

function updateCount() {
  const found = clusters.filter((c) => c.visited).length;
  $("count").textContent = `${found} of ${clusters.length} memories uncovered`;
  $("done").hidden = found < clusters.length;
}

function goTo(next) {
  stage = next;
  for (const id of ["opening", "intro", "ending"]) $(id).classList.toggle("show", id === next);
  $("hud").classList.toggle("show", next === "explore");
}

document.querySelectorAll("[data-go]").forEach((button) =>
  button.addEventListener("click", () => goTo(button.dataset.go)));
$("done").addEventListener("click", () => goTo("ending"));
$("restart").addEventListener("click", () => {
  clusters.forEach((c) => (c.visited = false));
  burst = [];
  updateCount();
  goTo("opening");
});
