# Products

> Prodhosh V S: five free tools anyone can install.

Five free, open-source products anyone can use today.

## EveryScreen

Your site on 100 real devices, one click.

|  |  |
| --- | --- |
| Kind | Chrome extension |
| Link | https://everyscreen.pages.dev |
| Price | Free |

### Why it exists

You finish a page on a laptop, it looks great, and then someone sends a screenshot from their phone with the button cut in half. Device mode in the browser shows one viewport at a time and does not look like the device.

### What it does

- Click it on any page, localhost included, and the page opens inside real-size devices
- 100 devices in six families: iPhone, Android, tablets, laptops, desktops, and TV, watch and home
- Up to four devices side by side, with links and scrolling kept in step
- You stay signed in, because the preview is part of the page you are on
- Real CSS sizes, pixel ratios, user agents and system bars
- Foldables that fold, with a cover screen
- Screenshots as PNG, JPEG or WebP, and screen recording as MP4, WebM or GIF
- Custom devices with import and export, and keyboard shortcuts for everything
- Private: no account, no analytics and no server

### How it is built

- A Chrome extension that draws its interface in a shadow root, so the site cannot restyle it
- Each device is a frame at the exact viewport of that device, scaled with a CSS transform
- A session rule limited to that one tab makes sites that refuse to be framed work inside the preview only

### Status

Open source and installable from source. The Chrome Web Store listing is described as in review.

## ForkGuard

Catches malware hiding in a repo before you run it.

|  |  |
| --- | --- |
| Kind | CLI, GitHub Action |
| Link | https://forkguard.pages.dev |
| Install or run | `npx forkguard` |
| Price | Free |

### Why it exists

A malware campaign called PolinRider hides in config files, fake fonts and editor tasks, and pushes itself into the repositories of people it infects. Prodhosh found it in his own old repositories and built the tool to find and remove it.

### What it does

- `npx forkguard scan` checks the computer, the projects on it, GitHub repositories on every branch, suspicious force-pushes, and installed AI agent skills
- It changes nothing until you say yes
- Restores original files from git history where possible
- Opens a pull request for each infected GitHub repository
- Prints the recovery steps, because a stolen token keeps working until it is revoked
- Checks a stranger’s repository before you clone it: `forkguard owner/repo`
- Also runs as a GitHub Action, and prints JSON for scripts

### How it is built

- A Node.js command line tool for Node 18 or newer with nothing else to install
- Looks for known traces, and for what code does (decode, fetch, run) whatever it is called

## Fuji Home

A calm, ad-free home for your TV.

|  |  |
| --- | --- |
| Kind | Android TV home screen |
| Link | https://github.com/PRODHOSH/fuji-home |
| Price | Free |

### Why it exists

Most Android TV home screens are a billboard. Fuji Home replaces the ads, trailers and recommendations with one quiet screen: a photo, a big clock and the apps you use. It started because Prodhosh loves Mount Fuji and wanted the family TV to calm down.

### What it does

- The mountain stands in front of the clock, like a phone lock screen
- A dock with your apps and a Keep watching row
- Weather for your city, notifications, inputs, Wi-Fi and settings
- 33 wallpapers: Mount Fuji, Kyoto temples, Tokyo at night and the Swiss Alps
- A night mode, and a screensaver that drifts to a new wallpaper every ten minutes
- Optional add-ons such as NBA
- A full backup and a restore script before anything on the TV changes

### How it is built

- An ordinary Android app used as the home screen: nothing is rooted or flashed
- The depth cut-out is prepared once on a computer, so it stays fast on TVs with 2 GB of memory

## Hatch

A Dynamic Island for your MacBook notch.

|  |  |
| --- | --- |
| Kind | Mac app |
| Link | https://github.com/PRODHOSH/hatch |
| Price | Free |

### Why it exists

The notch of a MacBook is a black gap that does nothing. Hatch turns it into a small live display.

### What it does

- Music with album art and a draggable bar, for two players at once
- Volume and brightness beside the notch, and earbud battery
- Calendar, reminders and the state of the Mac
- One-click screenshots and recordings
- A pill that shows when a Claude Code session is working, waiting or done

### Good to know

Free and open source. Made to be easy on the battery.

## Explore Once

Claude explores a site once, Python replays it.

|  |  |
| --- | --- |
| Kind | Skills for Claude |
| Link | https://github.com/PRODHOSH/explore-once |
| Install or run | `npx skills add PRODHOSH/explore-once` |
| Price | Free |

### Why it exists

When Claude drives a browser it re-reads the page on every click. Do the same task five times and you pay five times.

### What it does

- Claude works a task out once, saves the path as a short Python script, and the script runs from then on
- Claude is called back only when a website changes and a step breaks
- Five skills: browser-script-compiler, web-image-generation, gallery-harvest, form-filler and ui-regression-suite
- Anything that sends, submits or posts stops for approval first
- Passwords, card details and CAPTCHAs are always left to the person

### How it is built

- Python with Playwright and Pillow
- Installs with the skills.sh command line tool or as a Claude Code plugin
- 53 automated tests against local test pages

[All pages](https://prodhosh.me/llms.txt)
