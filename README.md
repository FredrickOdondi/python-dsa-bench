# Python DSA bench

**Learn Python, algorithms and data science by watching real programs run on small machines.**

### [Open the live app →](https://dsa.72-60-215-34.sslip.io)

It runs in the browser and installs on a phone or laptop. There is no account to make.

![The home page, with a till that runs a real Python program](docs/home.webp)

## Why it exists

Most beginners don't get stuck on syntax. They get stuck because they can't see what the program is doing. A tutorial shows the code, then the output, and leaves the middle to the imagination.

This app shows the middle. A list is a shelf with numbered places. A loop is a tag that moves from one thing to the next. A dictionary is a cabinet of labelled drawers. You step through a program one line at a time and the machine moves with it.

It is one path from `print("Hello")` to choosing between scikit-learn models, so nobody has to change tools halfway.

## What's inside

| Stage | What you get |
|---|---|
| **Python from zero** | 31 lessons, from names and loops to classes. You predict each line before it runs. |
| **Do it by hand** | 29 rounds where you move the objects and Python writes down what you did. |
| **Algorithms** | 27 lessons: searching, sorting, stacks, trees, graphs, dynamic programming. Plus a playground for your own code. |
| **Data analytics and data science** | 38 lessons on pandas, charts, statistics and scikit-learn. |
| **Practice** | 176 tasks checked against real answers, and a daily warm-up of 161 cards. The ones you miss come back the next day, and the ones you know rest longer. |
| **Projects** | 6 programs written from an empty page, and 13 data reports. |

### Do it by hand

Some ideas don't land by reading. Here you make the choice, and the machine shows what it means. This one is `print` against `return`: one lights up the screen, the other puts a value on the tray for the program to use.

![A function drawn as a machine with a screen and a tray](docs/by-hand.webp)

### Algorithms you can step through

Every picture is drawn from a trace of the program that is really running. Change the code and the machine changes too.

![A binary search tree being built, beside the code that builds it](docs/algorithm.webp)

### Data science on the same bench

A table is a rack of rows. Here `groupby` has dealt them into one pile per item, and the learner predicts the total before pandas shows it. The models are built by hand first, then with scikit-learn.

![A groupby lesson: rows of a sales table sorted into four coloured piles](docs/data.webp)

### On a phone

<p>
<img src="docs/phone-home.webp" width="32%" alt="The home page on a phone">
<img src="docs/phone-hand.webp" width="32%" alt="A by-hand round on a phone, asking for one equals sign or two">
<img src="docs/phone-lesson.webp" width="32%" alt="A loop lesson on a phone">
</p>

## How it works

```mermaid
flowchart LR
  subgraph Build["Build (Node and Python)"]
    C[Lessons, tasks, projects] --> V[Run every program in CPython]
    V -->|one wrong claim stops the build| D[Compressed static files]
  end
  subgraph Browser
    E[Editor] --> P[Python in WebAssembly]
    P --> T[Tracer: every line, every value]
    T --> M[SVG machines]
  end
  D --> Browser
  E -. question and context .-> S[Small Node server]
  S -. streamed answer .-> E
  S --> O[OpenAI]
```

The learner's Python runs in their own browser, through [Pyodide](https://pyodide.org). A tracer built on `sys.settrace` records each line, each variable and each object. The machines draw that record, so the pictures can't drift away from the code.

## Decisions worth knowing about

**A wrong lesson can't ship.** Beginners can't tell when the teacher is mistaken. So the build runs the content through real Python: each line the app writes for a learner, each answer it accepts, each wrong answer it explains, each error message it quotes. One mismatch stops the build, and the deploy with it.

| Checked on every full build | |
|---|---|
| Programs behind the by-hand rounds | 743 |
| Programs behind the data lessons and reports | 1,164 |
| Sums in the model machines, compared with scikit-learn | 4,357 |
| Practice tasks, each with a reference solution | 176 |
| Warm-up cards, in every variant | 161 cards, 483 variants |

**Learner code never touches the server.** Running strangers' Python on a server means sandboxes, queues and a bill. In the browser it costs nothing to run and needs no protection from other users. The price is a download on first use, so Python loads in the background, and pandas and scikit-learn load only when a lesson needs them.

**No framework.** The page is plain JavaScript and SVG. The app's own code, styles and first page come to about 280 KB compressed. The server is one file with no dependencies. The cost is that some things a framework gives you, I had to write.

**The tutor sees what you see.** It gets your code, the current line, the variables and the failing tests, so it can point at the actual problem. It is asked for a hint before a full solution. The API key stays on the server, and questions are limited per visitor and per day so the cost has a ceiling.

**Mistakes show while you type.** The editor colours a name green once it exists and red if it can't work there, and marks both halves of a wrong bracket pair. It follows Python's scope rules, and the build checks the bracket marks against 1,617 programs so it doesn't cry wolf.

**Made for weak connections.** A service worker keeps the app on the device. If the network is slow, the saved page opens after 1.2 seconds. Each file carries its version, so an update only downloads what changed. Progress is stored on the device.

## Run it

You need Node 20 or newer and Python 3.12.

```bash
python3 -m pip install -r requirements.txt
npm run build
npm start
```

Then open http://localhost:8080. A full build takes a few minutes, because it runs every check. When you're only changing the page, `npm run pages` reuses the last checked results and takes seconds.

The tutor is optional. To turn it on, start the server with `OPENAI_API_KEY` set. The other settings are in [`server/.env.example`](server/.env.example).

## Deploy it

It runs in one small Docker container behind any HTTPS proxy.

1. On the server, make a folder with a `.env` based on `server/.env.example`.
2. Copy `deploy.env.example` to `deploy.env` and fill in your server.
3. Run `./deploy.sh`. It builds, checks, uploads, restarts the container and asks the live site if it's healthy.

## Find your way around

| Files | What they do |
|---|---|
| `course*.mjs`, `lessons.mjs`, `tasks.mjs`, `data-*.mjs`, `projects*.mjs`, `warm-cards.mjs` | The content |
| `tracer.py`, `datatrace.py` | Record what a program does |
| `machines.js`, `works.js`, `rack.js`, `kit-machines.js`, `hands-*.js` | Draw it |
| `editor.js`, `typing.js`, `names.js`, `brackets.js`, `autocomplete.js` | The editor's help while you type |
| `check-*.mjs`, `compile-*.mjs` | Hold the content against real Python |
| `build.mjs`, `ship.mjs` | Put the app together and compress it |
| `server/` | Static files and the tutor |

## Known limits

- Progress lives in one browser. There is no sync between devices yet.
- The tutor needs a connection, and so does the first download of Python.
- Traces stop after 1,500 steps, which is plenty for learning and too few for heavy programs.
- It has been tested at phone sizes in a desktop browser, not yet across a range of real phones.

## Credits

The solid-looking drawings are built on [Anatomy](https://github.com/wheresryan22/anatomy) by Ryan (MIT, copied in [`vendor/anatomy`](vendor/anatomy)). Python in the browser is [Pyodide](https://pyodide.org), and the editor is [CodeMirror](https://codemirror.net/5/). The datasets are made up by `make-data.py`.

Built by [Fredrick Odondi](https://github.com/FredrickOdondi) in Nairobi.
