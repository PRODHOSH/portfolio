<div align="center">

<img src="docs/home.webp" width="100%" alt="The title screen: a great wave, Mount Fuji and a small red plane, drawn like a woodblock print">

# Prodhosh's Islands

My portfolio is ten islands. You get a plane.

**[Fly it](https://prodhosh.me)** &nbsp;·&nbsp; **[Just read it](https://prodhosh.me/?page)**

</div>

<br>

<img src="public/pilot.webp" width="300" align="right" alt="A clay Prodhosh with curly hair and a striped shirt, leaning on the red plane and waving">

## Hi, I'm Prodhosh

I'm a freelance full-stack developer and designer from Chennai.

I went to Japan once and I haven't stopped thinking about Mount Fuji since. I already put it on [my family's TV](https://github.com/PRODHOSH/fuji-home), so my portfolio was always going to have it too, with a big wave in front.

Then I kept adding things I love. I'm a huge Steph Curry fan, so there's a giant hoop standing in the sea, and yes, you can fly through it. There's an octopus. There's a whale. And if you keep climbing, there's space.

[Bruno Simon](https://bruno-simon.com) showed me that a portfolio can be a place you visit. This one is mine.

<br clear="right">

## Take off

Hold <kbd>W</kbd>, then steer with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>. The plane helps you land. Phones and gamepads work too.

Press <kbd>P</kbd> wherever you are and you get a print of your plane in front of Mount Fuji, to keep.

<table>
<tr>
<td width="50%"><img src="docs/takeoff.webp" alt="The red plane takes off from the home airfield and flies out over the sea"><br><sub>That red thing in the water is the octopus.</sub></td>
<td width="50%"><img src="docs/city.webp" alt="Landing at Lantern City at night, with every shop window lit"><br><sub>Lantern City, where every shop is a project. Go at night.</sub></td>
</tr>
</table>

## Ten places to land

| | | |
|---|---|---|
| <kbd>1</kbd> | **Home Airfield** | Who I am |
| <kbd>2</kbd> | **Lantern City** | 28 projects |
| <kbd>3</kbd> | **Night Market** | Five free products |
| <kbd>4</kbd> | **Maker Town** | What I can build for you |
| <kbd>5</kbd> | **Mount Fuji** | My experience, one camp per role |
| <kbd>6</kbd> | **Seaside School** | Two degrees, and that hoop |
| <kbd>7</kbd> | **Shrine of Gates** | Certificates |
| <kbd>8</kbd> | **Festival Ground** | Awards |
| <kbd>9</kbd> | **Hot Spring Village** | Questions people ask me |
| <kbd>0</kbd> | **Last Light** | How to reach me |

Press a number and the autopilot flies you there.

<table>
<tr>
<td width="50%"><img src="docs/landing.webp" alt="The plane lands itself on the Festival Ground and a card about an award opens"><br><sub>It lands itself and opens the first card.</sub></td>
<td width="50%"><img src="docs/festival.webp" alt="The Festival Ground at night: six award monuments, lantern strings and fireworks in front of Mount Fuji"><br><sub>The Festival Ground after dark.</sub></td>
</tr>
</table>

## Keep climbing

Nobody told the plane how high it can go. Fly up long enough and it turns into a spaceship.

<table>
<tr>
<td width="50%"><img src="docs/leaving-earth.webp" alt="The plane climbs out of the sky and becomes a spaceship"><br><sub>Leaving Earth.</sub></td>
<td width="50%"><img src="docs/black-hole.webp" alt="The spaceship approaches a black hole with a bright, bent disc"><br><sub>The black hole bends light, worked out for every pixel. You can fly in.</sub></td>
</tr>
<tr>
<td><img src="docs/mars-landing.webp" alt="The spaceship lands on Mars in a cloud of dust"><br><sub>Fourteen worlds to land on. The planets are where they really are today.</sub></td>
<td><img src="docs/moon-race.webp" alt="Racing rovers on the Moon"><br><sub>Every world has a challenge. This is the Moon Grand Prix.</sub></td>
</tr>
</table>

## In a hurry?

There's an ordinary page with the same work and no flying. The 3D world stays asleep until you ask for it.

<img src="docs/page.webp" width="100%" alt="Scrolling through the page version, where the projects stack up like cards">

<br>

<div align="center">
<img src="docs/phone.webp" width="88%" alt="Four phone screens: the title, flying with touch controls, and two open cards">
<br><sub>On a phone, dressed for Christmas. It snows here from 20 December to New Year's Day.</sub>
</div>

## How it's made

[Three.js](https://threejs.org), [TypeScript](https://www.typescriptlang.org), [GSAP](https://gsap.com) and [Vite](https://vite.dev). No framework. Built with Claude Opus 5.6.

- **No 3D models.** The plane, the islands and the people are all made in code.
- **No audio files.** The engine, the sea and the music are played live by the browser.
- **One place for the words.** The islands, the page and the [version for AI](public/llms.txt) all read [`src/content.ts`](src/content.ts).
- **Nobody is tracked by surprise.** Analytics load only after you say yes. The [privacy notice](https://prodhosh.me/privacy) is short and in plain words.

Shared leaderboards and notes in bottles have their own small server: [portfolio-worker](https://github.com/PRODHOSH/portfolio-worker). The site works without it.

<details>
<summary><b>Run it yourself</b></summary>

<br>

You need Node 22 or newer.

```bash
npm install
npm run dev
```

It opens at [localhost:5250](http://localhost:5250). `npm run build` puts the finished site in `dist`.

| Setting, all optional | What it does |
|---|---|
| `SITE_URL` | The site's address, for the sitemap and share image |
| `VITE_API_URL` | The worker's address, which turns on shared leaderboards and notes |
| `VITE_GA_ID`, `VITE_CLARITY_ID` | Your own analytics IDs, or empty for none. Mine are in [`src/ids.ts`](src/ids.ts), so please change them |

</details>

<details>
<summary><b>Credits</b></summary>

<br>

- Fonts: [Dela Gothic One](https://fonts.google.com/specimen/Dela+Gothic+One), [Zen Maru Gothic](https://fonts.google.com/specimen/Zen+Maru+Gothic) and [Bungee](https://fonts.google.com/specimen/Bungee), SIL Open Font License
- Stickers: [Stick It Up](https://stickitupx.com/stickers) by Samiran De, [MIT License](docs/stickers/LICENSE)
- Orbits: [JPL's approximate positions of the planets](https://ssd.jpl.nasa.gov/planets/approx_pos.html)
- My older portfolio: [`old-portfolio`](https://github.com/PRODHOSH/portfolio/tree/old-portfolio)

You're welcome to read the code and learn from it. Please don't publish the site as your own. The [terms](https://prodhosh.me/terms) say the rest.

</details>

<br>

<div align="center">

<img src="docs/stickers/peace.svg" width="64" alt="">

### Want something like this?

[Book a free 15-minute call](https://cal.com/itzprodhosh/15min) or write to [hello@prodhosh.me](mailto:hello@prodhosh.me)

[LinkedIn](https://www.linkedin.com/in/prodhoshvs) &nbsp;·&nbsp; [X](https://x.com/prodhosh3) &nbsp;·&nbsp; [GitHub](https://github.com/PRODHOSH)

</div>
