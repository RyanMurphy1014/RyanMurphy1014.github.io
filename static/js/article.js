// Article outline and reading progress. Runs on any page with an .article-body
// and does nothing elsewhere. The outline is built from the article's own h2
// and h3 headings, so a new article needs no extra markup.
(() => {
    const body = document.querySelector(".article-body")
    if (!body) return

    const WORDS_PER_MINUTE = 220
    const ACTIVE_OFFSET = 120 // px from the top at which a section counts as current

    const headings = [...body.querySelectorAll("h2, h3")]
    const wide = matchMedia("(min-width: 1400px)") // keep in step with main.css
    const countWords = (el) => el.textContent.trim().split(/\s+/).length
    // Collapsed code is optional reading, so it does not count.
    const words = [...body.querySelectorAll("details")]
        .reduce((total, el) => total - countWords(el), countWords(body))
    const minutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE))

    function assignIds() {
        for (const heading of headings) {
            if (heading.id) continue
            const slug = heading.textContent.trim().toLowerCase()
                .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "section"
            let id = slug
            for (let n = 2; document.getElementById(id); n++) id = `${slug}-${n}`
            heading.id = id
        }
    }

    function buildOutline() {
        const nav = document.createElement("nav")
        nav.className = "outline"
        nav.id = "article-outline"
        nav.setAttribute("aria-label", "Article outline")

        const title = document.createElement("p")
        title.className = "outline-title"
        title.textContent = "Contents"

        const list = document.createElement("ul")
        for (const heading of headings) {
            const link = document.createElement("a")
            link.href = `#${encodeURIComponent(heading.id)}`
            link.textContent = heading.textContent.trim()
            const item = document.createElement("li")
            item.className = `outline-${heading.localName}`
            item.append(link)
            list.append(item)
        }
        nav.append(title, list)
        return nav
    }

    function buildProgress() {
        const button = document.createElement("button")
        button.type = "button"
        button.className = "progress"
        button.innerHTML = `
            <svg viewBox="0 0 64 64" aria-hidden="true">
                <circle class="progress-track" cx="32" cy="32" r="29"/>
                <circle class="progress-fill" cx="32" cy="32" r="29" pathLength="1"/>
            </svg>
            <span class="progress-label">${minutes} min</span>`
        return button
    }

    assignIds()
    const progress = buildProgress()
    const fill = progress.querySelector(".progress-fill")
    const outline = headings.length ? buildOutline() : null
    const links = outline ? [...outline.querySelectorAll("a")] : []

    function setOpen(open) {
        outline.hidden = !open
        progress.setAttribute("aria-expanded", String(open))
    }

    if (outline) {
        const hint = document.createElement("span")
        hint.className = "progress-hint"
        hint.setAttribute("aria-hidden", "true")
        hint.textContent = "\u2261"
        progress.append(hint)
        progress.setAttribute("aria-controls", outline.id)
        progress.setAttribute("aria-label", `${minutes} min read, article outline`)

        // The sidebar starts open; the small-screen panel starts closed.
        setOpen(wide.matches)
        wide.addEventListener("change", () => setOpen(wide.matches))
        progress.addEventListener("click", () => setOpen(outline.hidden))
        outline.addEventListener("click", (e) => {
            if (!wide.matches && e.target.closest("a")) setOpen(false)
        })
        document.addEventListener("click", (e) => {
            if (!wide.matches && !outline.contains(e.target) && !progress.contains(e.target)) setOpen(false)
        })
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && !wide.matches && !outline.hidden) {
                setOpen(false)
                progress.focus()
            }
        })
        document.body.append(outline)
    } else {
        progress.disabled = true
        progress.setAttribute("aria-label", `${minutes} min read`)
    }
    document.body.append(progress)

    let active = -1

    function setActive(index) {
        if (index === active) return
        links[active]?.removeAttribute("aria-current")
        links[index]?.setAttribute("aria-current", "true")
        active = index

        // Keep the current entry visible when the outline itself scrolls.
        const link = links[index]
        if (!link || outline.hidden) return
        const box = outline.getBoundingClientRect()
        const row = link.getBoundingClientRect()
        if (row.top < box.top) outline.scrollTop -= box.top - row.top
        if (row.bottom > box.bottom) outline.scrollTop += row.bottom - box.bottom
    }

    function update() {
        // Full once the end of the article, not the footer, is on screen.
        const distance = body.getBoundingClientRect().bottom + scrollY - innerHeight
        const read = distance > 0 ? Math.min(Math.max(scrollY / distance, 0), 1) : 1
        fill.style.strokeDashoffset = 1 - read

        const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2
        setActive(atEnd
            ? headings.length - 1
            : headings.findLastIndex((h) => h.getBoundingClientRect().top <= ACTIVE_OFFSET))
    }

    let queued = false
    function queueUpdate() {
        if (queued) return
        queued = true
        requestAnimationFrame(() => {
            queued = false
            update()
        })
    }

    addEventListener("scroll", queueUpdate, { passive: true })
    addEventListener("resize", queueUpdate)
    new ResizeObserver(queueUpdate).observe(body)
    update()

    // The ids did not exist when the browser first looked for a shared #section.
    if (location.hash) {
        const id = decodeURIComponent(location.hash.slice(1))
        headings.find((h) => h.id === id)?.scrollIntoView()
    }
})()
