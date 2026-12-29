# AI career mentor

A career mentor chatbot for VTU 5th semester AI students. It gives career advice, suggests mini projects, reviews resumes, runs mock interviews and builds a 12-week plan. It is not an official VTU service.

The look is drawn from the Western Ghats: a hornbill mentor, milestone stones, and a trail over semesters 5 to 8. It follows your computer's light or dark setting, and motion stops if you have asked your computer to reduce it.

It runs on your own computer. The answers come from an AI model on NVIDIA's API.

## Run it

You need Python 3.9 or newer ([download](https://www.python.org/downloads/)) and an internet connection.

**Mac or Linux:** open Terminal, type `bash ` with a space after it, drag `start.sh` into the window and press Enter.
**Windows:** double-click `start.bat`.

The first run takes longer because it installs two packages. Your browser then opens http://localhost:5050. To stop the app, press Ctrl+C in the Terminal window.

## Add your NVIDIA key

The app opens on its Setup page the first time.

1. Sign in or create an account at https://build.nvidia.com. It may ask to verify your phone.
2. Open a model marked Free Endpoint and choose to generate an API key.
3. Paste the key on the Setup page and press **Save and test**.

The key is saved in a file named `.env` in this folder. Never share that file or put it on GitHub. `.gitignore` already leaves it out.

NVIDIA's free access is a trial for testing, not for a public service, and it has rate limits. NVIDIA records what you send and may use it to improve its products, so leave out names, phone numbers and anything confidential.

## How it works

    Browser: static/index.html  ->  static/api.js  ->  app.py  ->  NVIDIA API
                                                         |
                                                   data/mentor.db

| File | What it does |
|---|---|
| `static/index.html` | The structure of the page |
| `static/style.css` | Colours, layout and motion, for day and night |
| `static/scene.js` | All the artwork, drawn as SVG: the hills, the hornbill, the trail and the bamboo gauges |
| `static/app.js` | Chat, plan, profile and setup. The mentor's instructions (`RULES`), modes (`MODES`) and VTU subjects (`SCHEME`) are here. |
| `static/api.js` | Sends the page's requests to the server and reads the streamed answer |
| `static/vendor/` | Fonts and the PDF reader, with their licences |
| `app.py` | Flask server: calls the model, checks its output, saves data in SQLite |
| `start.sh`, `start.bat` | Set up and start the app |

- **Streaming:** `/api/chat` sends one JSON object per line, so the answer appears as it is written.
- **Tool calling:** the model can call `add_tasks`. The server checks the tasks, and the page adds them to the plan.
- **Structured output:** `/api/plan` asks for JSON that follows `PLAN_SCHEMA`.
- **Profile as context:** the page adds the student's profile and open tasks to the instructions for every question.

## Change things

- **Model:** type another model name on the Setup page. NVIDIA changes its free models from time to time. Plans need a model that supports JSON output, and "Add the steps to my plan" needs one that supports tool calling.
- **Port:** add `PORT=5051` to `.env`.
- **Syllabus:** the subjects come from [VTU's 2022 scheme for AI and ML](https://vtu.ac.in/pdf/2022_3to8/58aimlsch.pdf). For another scheme, edit `SCHEME` in `static/app.js`.
- **Erase your data:** stop the app and delete the `data` folder.

It is made for one person on one computer. To put it on the internet, add logins, a production server and an API plan that allows it.

AI advice can be wrong. Check deadlines, fees and offers yourself.
