export type Lang = "en" | "it";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");
/** Prefix a site path with the deploy base and the language folder. */
export const href = (lang: Lang, path = "/") =>
  `${base}${lang === "it" ? "/it" : ""}${path}`;
export const asset = (path: string) => `${base}${path}`;

export const contact = {
  email: "giulianotesta2000@hotmail.it",
  linkedin: "https://www.linkedin.com/in/giuliano-testa-594b8923b",
  github: "https://github.com/GiulianoTesta",
  cv: "/cv/giuliano-testa-cv.pdf",
};

const en = {
  htmlTitle: "Giuliano Testa — Full Stack Developer & UI Designer",
  description:
    "Giuliano Testa is a full stack developer and UI designer from Catania, Italy. He designs interfaces and builds them end to end.",
  nav: {
    work: "Work",
    about: "About",
    experience: "Experience",
    contact: "Contact",
    menu: "Menu",
    close: "Close",
  },
  touch: "Get in touch",
  cv: "Download CV",
  langLabel: "Leggi in italiano",
  hero: {
    eyebrow: "Full Stack Developer & UI Designer",
    line1: "Giuliano Testa",
    pre: "Building ",
    stencil: "DIGITAL",
    post: " experiences",
    seeWork: "See work",
    scroll: "Scroll to explore",
  },
  work: {
    label: "01 — Selected work",
    cta: "Read the case study",
    listLabel: "Projects",
    live: "Live site",
    facts: { role: "Role", stack: "Stack", type: "Type", year: "Year" },
    // one entry per published project (1 = featured layout, 2+ = arc list); img = preview in /public, page = case study path
    projects: [
      {
        title: "Senpai Tattoo",
        img: "/work/senpai/hero.jpg",
        page: "/work/senpai-tattoo",
        live: "https://senpaitattoo.it/",
        role: "Design, development, hosting",
        stack: "Astro",
        type: "Pro bono",
        year: "2026",
        sub: "The website of a tattoo studio in Paternò, built to read like a manga volume. I designed it, built it and put it online.",
      },
    ],
  },
  stack: {
    rowA: "SELECTED WORK / CREATIVE DEVELOPMENT /",
    rowB: "DIGITAL EXPERIENCES /",
    tag: "02 — About",
    line1: "The tools I",
    pre: "",
    stencil: "BUILD",
    post: " with",
    groups: [
      "Frontend",
      "Backend",
      "Data",
      "Design & tools",
      "AI",
      "Development Tools",
    ],
    bio: "Computer Science graduate with a soft spot for interface design. I design in Figma, then build the front end and the back end and put it online myself.",
  },
  exp: {
    label: "03 — Experience",
    title: "Experience",
    present: "Present",
    work: "Work",
    edu: "Education",
    // edu: true = listed under Education; empty detail = row does not expand
    rows: [
      {
        date: "Sep 2026 — Present",
        role: "Full Stack Developer",
        org: "Supply Chain Italia",
        detail:
          "Full stack development of web portals for the company’s clients.",
      },
      {
        date: "Jun — Sep 2026",
        role: "Software Testing Intern",
        org: "Alten — Aerospace & Defense",
        detail:
          "Testing on the CIMR satellite (Copernicus Imaging Microwave Radiometer), using a proprietary Thales language.",
      },
      {
        date: "2026",
        role: "BSc in Computer Science",
        org: "University of Catania",
        detail: "",
        edu: true,
      },
    ],
    langs: "Languages",
    langsValue: "Italian — native · English — B2",
  },
  contact: {
    label: "04 — Contact",
    line1: "Get in touch",
    pre: "Let’s ",
    stencil: "CREATE",
    note: "Have a project, an idea or just want to talk design and code? Write me.",
    rights: "Designed and built by Giuliano Testa",
  },
  cs: {
    back: "Back to home",
    kicker: "Case study — Pro bono",
    title: "Senpai Tattoo",
    stencil: "STUDIO",
    meta: [
      ["Role", "Design, development, hosting"],
      ["Stack", "Astro"],
      ["Type", "Pro bono, end to end"],
    ],
    live: "Visit the live site",
    blocks: [
      {
        h: "The brief",
        p: "A tattoo studio in Paternò (Catania) needed a site that felt like the studio itself: loud, graphic and rooted in manga culture. It had to present the artists and their styles, show the work and make booking a one-tap action.",
        img: "patto",
        alt: "The opening chapter “Il patto” of the Senpai Tattoo site",
      },
      {
        h: "The idea: a manga volume",
        p: "The site reads like a manga volume. A loading screen opens “vol. 01”, a numbered chapter bar (0–6) works as navigation and every section is a chapter with its own Japanese title in a speech bubble.",
        img: "cast",
        alt: "The “Il cast” chapter with four artist cards",
      },
      {
        h: "Artists, styles, process",
        p: "Each artist has a collectible card that reacts on hover. Before booking, visitors can browse the styles and follow the six-step process, “from paper to skin”.",
        img: "process",
        alt: "The process chapter of the Senpai site",
      },
      {
        h: "Gallery and booking",
        p: "Finished pieces are shown as manga plates, tagged by style and artist. Booking goes straight to WhatsApp or email, with hours, address, map and socials one tap away.",
        img: "tavole",
        alt: "The “Tavole” gallery with tattoo photos framed like manga panels",
      },
    ],
    did: "What I did",
    didList: [
      "Art direction and UI design",
      "Front-end development in Astro",
      "Animations and interactions",
      "Deployment and hosting",
    ],
    next: "More case studies are on the way.",
  },
  notFound: {
    title: "Page not found",
    h: "This page doesn’t exist",
    p: "The address may be mistyped, or the page has moved. The home page links to my work, experience and contacts.",
  },
};

const it: typeof en = {
  htmlTitle: "Giuliano Testa — Full Stack Developer & UI Designer",
  description:
    "Giuliano Testa è un full stack developer e UI designer di Catania. Progetta interfacce e le sviluppa dall’inizio alla fine.",
  nav: {
    work: "Lavori",
    about: "Chi sono",
    experience: "Esperienza",
    contact: "Contatti",
    menu: "Menu",
    close: "Chiudi",
  },
  touch: "Contattami",
  cv: "Scarica il CV",
  langLabel: "Read in English",
  hero: {
    eyebrow: "Full Stack Developer & UI Designer",
    line1: "Giuliano Testa",
    pre: "Creo esperienze ",
    stencil: "DIGITALI",
    post: "",
    seeWork: "Vedi i lavori",
    scroll: "Scorri per esplorare",
  },
  work: {
    label: "01 — Lavori selezionati",
    cta: "Leggi il case study",
    listLabel: "Progetti",
    live: "Sito live",
    facts: { role: "Ruolo", stack: "Stack", type: "Tipo", year: "Anno" },
    projects: [
      {
        title: "Senpai Tattoo",
        img: "/work/senpai/hero.jpg",
        page: "/work/senpai-tattoo",
        live: "https://senpaitattoo.it/",
        role: "Design, sviluppo, hosting",
        stack: "Astro",
        type: "Pro bono",
        year: "2026",
        sub: "Il sito di uno studio di tatuaggi a Paternò, costruito per leggersi come un volume manga. L’ho progettato, sviluppato e messo online.",
      },
    ],
  },
  stack: {
    rowA: "SELECTED WORK / CREATIVE DEVELOPMENT /",
    rowB: "DIGITAL EXPERIENCES /",
    tag: "02 — Chi sono",
    line1: "Gli strumenti",
    pre: "con cui ",
    stencil: "CREO",
    post: "",
    groups: [
      "Frontend",
      "Backend",
      "Dati",
      "Design e tool",
      "AI",
      "Strumenti di sviluppo",
    ],
    bio: "Laureato in Informatica con una passione per il design delle interfacce. Progetto in Figma, poi sviluppo front-end e back-end e metto online il risultato.",
  },
  exp: {
    label: "03 — Esperienza",
    title: "Esperienza",
    present: "Oggi",
    work: "Lavoro",
    edu: "Formazione",
    rows: [
      {
        date: "Set 2026 — Oggi",
        role: "Full Stack Developer",
        org: "Supply Chain Italia",
        detail:
          "Sviluppo full stack di portali web per i clienti dell’azienda.",
      },
      {
        date: "Giu — Set 2026",
        role: "Stage — Software Testing",
        org: "Alten — Aerospace & Defense",
        detail:
          "Testing sul satellite CIMR (Copernicus Imaging Microwave Radiometer), con un linguaggio proprietario Thales.",
      },
      {
        date: "2026",
        role: "Laurea triennale in Informatica",
        org: "Università degli Studi di Catania",
        detail: "",
        edu: true,
      },
    ],
    langs: "Lingue",
    langsValue: "Italiano — madrelingua · Inglese — B2",
  },
  contact: {
    label: "04 — Contatti",
    line1: "Hai un progetto?",
    pre: "",
    stencil: "PARLIAMONE",
    note: "Scrivimi per un progetto, un’idea o anche solo per parlare di design e codice.",
    rights: "Progettato e sviluppato da Giuliano Testa",
  },
  cs: {
    back: "Torna alla home",
    kicker: "Case study — Pro bono",
    title: "Senpai Tattoo",
    stencil: "STUDIO",
    meta: [
      ["Ruolo", "Design, sviluppo, hosting"],
      ["Stack", "Astro"],
      ["Tipo", "Pro bono, dall’inizio alla fine"],
    ],
    live: "Visita il sito",
    blocks: [
      {
        h: "Il brief",
        p: "Uno studio di tatuaggi a Paternò (Catania) cercava un sito che somigliasse allo studio: forte, grafico e legato alla cultura manga. Doveva presentare artisti e stili, mostrare i lavori e permettere di prenotare con un tap.",
        img: "patto",
        alt: "Il capitolo di apertura “Il patto” del sito Senpai Tattoo",
      },
      {
        h: "L’idea: un volume manga",
        p: "Il sito si legge come un volume manga. Una schermata di caricamento apre il “vol. 01”, una barra di capitoli numerati (0–6) fa da navigazione e ogni sezione è un capitolo con il suo titolo giapponese in un balloon.",
        img: "cast",
        alt: "Il capitolo “Il cast” con le carte dei quattro artisti",
      },
      {
        h: "Artisti, stili, processo",
        p: "Ogni artista ha una carta collezionabile che reagisce all’hover. Prima di prenotare si possono sfogliare gli stili e seguire il processo in sei passaggi, “dal foglio alla pelle”.",
        img: "process",
        alt: "Il capitolo sul processo del sito Senpai",
      },
      {
        h: "Galleria e prenotazione",
        p: "I lavori finiti sono impaginati come tavole manga, ognuno con stile e artista. La prenotazione porta dritta a WhatsApp o email, con orari, indirizzo, mappa e social a portata di tap.",
        img: "tavole",
        alt: "La galleria “Tavole” con foto di tatuaggi incorniciate come vignette manga",
      },
    ],
    did: "Cosa ho fatto",
    didList: [
      "Art direction e UI design",
      "Sviluppo front end in Astro",
      "Animazioni e interazioni",
      "Deploy e hosting",
    ],
    next: "Altri case study in arrivo.",
  },
  notFound: {
    title: "Pagina non trovata",
    h: "Questa pagina non esiste",
    p: "L’indirizzo potrebbe essere sbagliato o la pagina è stata spostata. Dalla home trovi lavori, esperienza e contatti.",
  },
};

export const t = { en, it };
