"""AI career mentor for VTU AI students: a small Flask server.

It does three jobs:
  1. serves the web page in static/
  2. sends chats to a model on NVIDIA's API and streams the answer back
  3. saves the profile, plan and chats in data/mentor.db (SQLite)
"""
import json
import os
import re
import sqlite3
import threading
import webbrowser
from contextlib import closing
from pathlib import Path

import requests
from flask import Flask, Response, abort, jsonify, request

HERE = Path(__file__).resolve().parent
ENV_FILE = HERE / ".env"
DB_PATH = HERE / "data" / "mentor.db"
DEFAULT_MODEL = "nvidia/nemotron-3.5-super-vl-120b-a12b"
MAX_TOOL_ROUNDS = 4

app = Flask(__name__, static_folder="static", static_url_path="")
app.config["MAX_CONTENT_LENGTH"] = 2 * 1024 * 1024


# ---------- settings: kept in .env ----------

def read_settings():
    values = {}
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            key, sep, value = line.strip().partition("=")
            if sep and not key.startswith("#"):
                values[key.strip()] = value.strip().strip("\"'")
    return {
        "key": values.get("NVIDIA_API_KEY") or os.environ.get("NVIDIA_API_KEY", ""),
        "model": values.get("MODEL") or DEFAULT_MODEL,
        "url": values.get("NVIDIA_BASE_URL") or os.environ.get("NVIDIA_BASE_URL") or "https://integrate.api.nvidia.com/v1",
        "port": int(values.get("PORT") or 5050),
    }


def write_settings(**changes):
    """Change some lines of .env and leave the others as they are."""
    lines = ENV_FILE.read_text(encoding="utf-8").splitlines() if ENV_FILE.exists() else []
    for key, value in changes.items():
        new = f"{key}={value}"
        for i, line in enumerate(lines):
            if line.partition("=")[0].strip() == key:
                lines[i] = new
                break
        else:
            lines.append(new)
    ENV_FILE.touch(mode=0o600, exist_ok=True)
    ENV_FILE.chmod(0o600)  # only this user may read the key
    ENV_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")


@app.get("/api/settings")
def get_settings():
    settings = read_settings()
    return jsonify(hasKey=bool(settings["key"]), model=settings["model"])  # the key itself never leaves the server


@app.post("/api/settings")
def save_settings():
    body, settings = request.json, read_settings()
    key = str(body.get("key") or "").strip() or settings["key"]
    model = str(body.get("model") or "").strip() or DEFAULT_MODEL
    if not key:
        return jsonify(message="Paste your NVIDIA API key first."), 400
    if re.search(r"\s", key + model) or not (key + model).isascii():
        return jsonify(message="The key and the model name cannot contain spaces. Copy them again."), 400
    try:
        with ask([{"role": "user", "content": "Say OK."}], {**settings, "key": key, "model": model}, max_tokens=16):
            pass
    except MentorError as error:
        return jsonify(message=str(error)), 400
    write_settings(NVIDIA_API_KEY=key, MODEL=model)
    return jsonify(ok=True)


# ---------- only this computer may use the server ----------

@app.before_request
def local_only():
    if request.host.split(":")[0] not in ("127.0.0.1", "localhost"):
        abort(403)
    # Other websites cannot send JSON here without the browser asking first.
    if request.method != "GET" and not request.is_json:
        abort(415)


@app.get("/")
def home():
    return app.send_static_file("index.html")


# ---------- saved data: "profile", "plan" and "chats/<id>" ----------

def database():
    DB_PATH.parent.mkdir(exist_ok=True)
    con = sqlite3.connect(DB_PATH)
    con.execute("CREATE TABLE IF NOT EXISTS items (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
    return con


@app.get("/api/data")
def load_data():
    with closing(database()) as con:
        items = {key: json.loads(value) for key, value in con.execute("SELECT key, value FROM items")}
    return jsonify(
        profile=items.get("profile"),
        plan=items.get("plan"),
        chats=[value for key, value in items.items() if key.startswith("chats/")],
    )


@app.put("/api/data/<path:key>")
def save_item(key):
    with closing(database()) as con, con:
        con.execute("INSERT OR REPLACE INTO items VALUES (?, ?)", (key, json.dumps(request.json)))
    return jsonify(ok=True)


@app.delete("/api/data/<path:key>")
def delete_item(key):
    with closing(database()) as con, con:
        con.execute("DELETE FROM items WHERE key = ?", (key,))
    return jsonify(ok=True)


# ---------- NVIDIA's API ----------

class MentorError(Exception):
    """A problem to show to the student in plain words."""


PROBLEMS = {
    202: "NVIDIA is busy. Wait a minute and try again.",
    401: "NVIDIA did not accept the key. Check it on the Setup page.",
    402: "Your NVIDIA account has no free use left.",
    403: "NVIDIA did not accept the key. Check it on the Setup page.",
    404: "This model is not available to your account. Choose another one on the Setup page.",
    410: "NVIDIA has retired this model. Choose another one on the Setup page.",
    429: "You have reached NVIDIA's limit for now. Wait a minute and try again.",
}


def ask(messages, settings=None, **options):
    """Open one streaming request. Returns the response, or raises MentorError."""
    settings = settings or read_settings()
    if not settings["key"]:
        raise MentorError("Add your NVIDIA key on the Setup page first.")
    body = {"model": settings["model"], "messages": messages, "stream": True, "max_tokens": 8192, **options}
    if settings["model"].startswith("nvidia/nemotron-3.5-super"):
        body["reasoning_effort"] = "low"  # quicker answers; this model also takes "none" and "high"
    try:
        response = requests.post(
            settings["url"] + "/chat/completions",
            headers={"Authorization": "Bearer " + settings["key"], "Accept": "text/event-stream"},
            json=body,
            stream=True,
            timeout=(15, 180),
        )
    except requests.RequestException as error:
        app.logger.error("Could not reach NVIDIA: %s", error)
        raise MentorError("Could not reach NVIDIA. Check your internet connection.") from error
    if response.status_code != 200:
        app.logger.error("NVIDIA answered %s: %s", response.status_code, response.text[:500])
        response.close()
        raise MentorError(PROBLEMS.get(
            response.status_code,
            f"NVIDIA returned an error ({response.status_code}). The Terminal window has the details.",
        ))
    return response


def read_stream(response):
    """Yield the parts of a streamed answer: ("text", str) or ("tool", dict) or ("finish", str)."""
    try:
        for line in response.iter_lines():
            if not line.startswith(b"data:"):
                continue
            data = line[5:].strip()
            if data == b"[DONE]":
                return
            chunk = json.loads(data)
            if chunk.get("error"):
                app.logger.error("NVIDIA stopped the answer: %s", chunk["error"])
                raise MentorError("NVIDIA stopped the answer. Try again.")
            for choice in chunk.get("choices") or []:
                delta = choice.get("delta") or {}
                # delta["reasoning_content"] holds the model's private notes: not shown
                if delta.get("content"):
                    yield "text", delta["content"]
                for call in delta.get("tool_calls") or []:
                    yield "tool", call
                if choice.get("finish_reason"):
                    yield "finish", choice["finish_reason"]
    except (requests.RequestException, ValueError) as error:
        app.logger.error("Answer broke off: %s", error)
        raise MentorError("The connection to NVIDIA broke off. Try again.") from error


ADD_TASKS = {
    "type": "function",
    "function": {
        "name": "add_tasks",
        "description": "Add tasks to the student's career plan. Use only when the student asks for it or agrees.",
        "parameters": {
            "type": "object",
            "properties": {
                "tasks": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "title": {"type": "string", "description": "One concrete action, under 12 words"},
                            "why": {"type": "string", "description": "How the student knows it is done"},
                        },
                        "required": ["title"],
                    },
                }
            },
            "required": ["tasks"],
        },
    },
}


def valid_tasks(arguments):
    """What the model sends is not trusted: keep only well-formed tasks."""
    try:
        tasks = json.loads(arguments)["tasks"]
    except (ValueError, KeyError, TypeError):
        return []
    if not isinstance(tasks, list):
        return []
    return [
        {"title": t["title"][:200], "why": str(t.get("why") or "")[:300]}
        for t in tasks[:8]
        if isinstance(t, dict) and isinstance(t.get("title"), str) and t["title"].strip()
    ]


def chat_events(messages):
    """Yield text, tasks and done events for one answer."""
    messages = list(messages)
    wrote = False
    finish = None
    for _ in range(MAX_TOOL_ROUNDS):
        said, calls, finish = "", {}, None
        with ask(messages, tools=[ADD_TASKS]) as response:
            for kind, part in read_stream(response):
                if kind == "text":
                    yield {"type": "text", "text": ("\n\n" if wrote and not said else "") + part}
                    said += part
                elif kind == "tool":  # a call arrives in pieces: join them by index
                    call = calls.setdefault(part.get("index", 0), {"id": "", "name": "", "arguments": ""})
                    piece = part.get("function") or {}
                    call["id"] = part.get("id") or call["id"]
                    call["name"] = piece.get("name") or call["name"]
                    call["arguments"] += piece.get("arguments") or ""
                else:
                    finish = part
        wrote = wrote or bool(said)
        if not calls or finish not in ("tool_calls", "stop"):
            break
        messages.append({
            "role": "assistant",
            "content": said or None,
            "tool_calls": [
                {"id": c["id"], "type": "function", "function": {"name": c["name"], "arguments": c["arguments"]}}
                for c in calls.values()
            ],
        })
        for call in calls.values():
            tasks = valid_tasks(call["arguments"]) if call["name"] == "add_tasks" else []
            if tasks:
                yield {"type": "tasks", "tasks": tasks}
            messages.append({
                "role": "tool",
                "tool_call_id": call["id"],
                "content": f"Added {len(tasks)} tasks." if tasks else "Error: no valid tasks were given.",
            })
    if not wrote:
        raise MentorError("The model sent an empty answer. Try again.")
    yield {"type": "done", "truncated": finish != "stop"}


def _object(**properties):
    return {
        "type": "object",
        "properties": properties,
        "required": list(properties),
        "additionalProperties": False,
    }


def _list(items):
    return {"type": "array", "items": items}


TEXT, NUMBER = {"type": "string"}, {"type": "integer"}
PLAN_SCHEMA = _object(
    summary=TEXT,
    skills=_list(_object(name=TEXT, now=NUMBER, need=NUMBER, close=TEXT)),
    phases=_list(_object(name=TEXT, tasks=_list(_object(title=TEXT, why=TEXT)))),
)


def plan_events(prompt):
    """Yield one plan event, with JSON that follows PLAN_SCHEMA."""
    schema = {"type": "json_schema", "json_schema": {"name": "plan", "strict": True, "schema": PLAN_SCHEMA}}
    with ask([{"role": "user", "content": prompt}], response_format=schema) as response:
        text = "".join(part for kind, part in read_stream(response) if kind == "text")
    try:
        plan = json.loads(text[text.index("{"):text.rindex("}") + 1])
    except ValueError as error:
        app.logger.error("Plan was not JSON: %s", text[:500])
        raise MentorError("The plan did not come out complete. Try again.") from error
    yield {"type": "plan", "plan": plan}


def as_lines(events):
    """Send events as one JSON object per line, and turn failures into messages."""
    def run():
        try:
            for event in events:
                yield json.dumps(event) + "\n"
        except MentorError as error:
            yield json.dumps({"type": "error", "message": str(error)}) + "\n"
        except Exception:
            app.logger.exception("Request failed")
            yield json.dumps({"type": "error", "message": "Something went wrong. The Terminal window has the details."}) + "\n"

    return Response(run(), mimetype="application/x-ndjson")


@app.post("/api/chat")
def chat():
    return as_lines(chat_events(request.json["messages"]))


@app.post("/api/plan")
def plan():
    return as_lines(plan_events(request.json["prompt"]))


if __name__ == "__main__":
    port = read_settings()["port"]
    address = f"http://localhost:{port}"
    print(f"\nAI career mentor is running. If your browser does not open, go to {address}\nPress Ctrl+C to stop.\n")
    if not os.environ.get("NO_BROWSER"):
        threading.Timer(1, webbrowser.open, [address]).start()
    app.run(host="127.0.0.1", port=port, threaded=True)
