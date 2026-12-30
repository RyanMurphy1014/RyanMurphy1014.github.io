const timeString = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
});

document.getElementById("time").innerText += (" " + timeString);

// Header beam: a dim line of box-drawing cells with a glow sweeping back and
// forth. Cells near the head heat up and then cool, which leaves a trail that
// stays smooth through the turns. The head moves by pixels, not whole cells.
// Every glyph used here is in the subset font; check that before adding more.
const beam = document.getElementById("ascii-beam")
const HEAD_FRAMES = ["·", "•", "*", "•"]
const HEAD_FRAME_SECONDS = 0.16
const CYCLE_SECONDS = 5 // one trip there and back, the same at every screen width
const COOL_SECONDS = 0.45
const GLOW_CELLS = 1.6

// Cell colours from cold to hot, following the palette in main.css.
const HEAT_COLORS = [[42, 38, 50], [84, 122, 130], [84, 172, 199], [120, 195, 167], [194, 225, 197]]

function heatColor(heat) {
    const scaled = Math.min(Math.max(heat, 0), 1) * (HEAT_COLORS.length - 1)
    const i = Math.min(Math.floor(scaled), HEAT_COLORS.length - 2)
    const mix = HEAT_COLORS[i].map((c, k) => Math.round(c + (HEAT_COLORS[i + 1][k] - c) * (scaled - i)))
    return `rgb(${mix.join(" ")})`
}

const head = document.createElement("span")
head.className = "beam-head"
let cells = []
let heat = []
let cellWidth = 0
let phase = 0 // 0 to 1 is one full trip there and back
let elapsed = 0
let lastTime = null

function buildBeam() {
    const style = getComputedStyle(beam)
    const width = beam.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)

    const probe = document.createElement("span")
    probe.textContent = "─".repeat(20)
    beam.append(probe)
    cellWidth = probe.getBoundingClientRect().width / 20
    probe.remove()

    const count = Math.max(2, Math.floor(width / cellWidth))
    if (count === cells.length) return

    heat = Array.from({ length: count }, (_, i) => heat[i] ?? 0)
    cells = heat.map((h) => {
        const cell = document.createElement("span")
        cell.textContent = "─"
        cell.style.color = heatColor(h)
        return cell
    })
    beam.replaceChildren(...cells, head)
}

function drawBeam(timestamp) {
    // Capped so returning to a background tab does not make the beam jump.
    const delta = lastTime === null ? 0 : Math.min((timestamp - lastTime) / 1000, 1 / 15)
    lastTime = timestamp
    elapsed += delta

    const span = cells.length - 1
    phase = (phase + delta / CYCLE_SECONDS) % 1
    const pos = span * (1 - Math.cos(2 * Math.PI * phase)) / 2 // eases at both ends

    const cooling = Math.exp(-delta / COOL_SECONDS)
    cells.forEach((cell, i) => {
        const glow = Math.exp(-(((i - pos) / GLOW_CELLS) ** 2))
        heat[i] = Math.max(heat[i] * cooling, glow)
        cell.style.color = heatColor(heat[i])
    })

    head.textContent = HEAD_FRAMES[Math.floor(elapsed / HEAD_FRAME_SECONDS) % HEAD_FRAMES.length]
    head.style.transform = `translateX(${pos * cellWidth}px)`

    requestAnimationFrame(drawBeam)
}

buildBeam()
new ResizeObserver(buildBeam).observe(beam)
document.fonts.ready.then(buildBeam)

// Visitors who ask for less motion get the still line.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    requestAnimationFrame(drawBeam)
}
