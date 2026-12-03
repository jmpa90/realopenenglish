"""The MCP server of the spoken-class plugin: five tools over streamable HTTP. Prototype, in-memory, local only.

Run from plugin/ (Python 3.11+, `pip install -r requirements.txt`):

  python -m roe_mcp.server                 serves http://127.0.0.1:3000/mcp and requires a bearer token
  python -m roe_mcp.server --token camila  prints a token for the demo learner "camila" and exits
  python -m roe_mcp.server --no-auth camila   serves without auth as that learner (MCP Inspector, quick looks)

Environment: ROE_MCP_PORT (3000), ROE_MCP_KEY, ROE_MCP_RESOURCE_URL, ROE_MCP_ISSUER_URL, and
ROE_MCP_RULES_IN_RESULT=1 to send the skill's instructions with the class (a trial without the packaged skill).

Tool metadata follows https://developers.openai.com/plugins/build/mcp-server.md and
https://developers.openai.com/plugins/build/auth.md as read on 3 Dec 2026: every tool has a title, a
"Use this when" description, explicit readOnlyHint/destructiveHint/openWorldHint, an output schema and a
per-tool `securitySchemes` entry.
"""
import argparse
import json
import os
from pathlib import Path
from typing import Annotated, Literal

from mcp.server.auth.settings import AuthSettings
from mcp.server.fastmcp import FastMCP
from mcp.types import CallToolResult, TextContent, ToolAnnotations
from pydantic import BaseModel, Field

from . import classes
from .auth import SCOPE, SiteTokenVerifier, account_id, mint_access_token
from .lessons import Lessons
from .store import MemoryStore, seed_account

SKILL = Path(__file__).resolve().parents[1] / "package" / "skills" / "spoken-class" / "SKILL.md"
DEV_KEY = "dev-only-key-for-the-in-memory-demo"   # not a secret: it signs tokens for demo data on loopback
INSTRUCTIONS = (
    "Tools for one learner's spoken English class. Before teaching, call get_next_class and teach only what "
    "it returns. When the learner says they want to finish, call save_class_note once, with the lesson_id "
    "that get_next_class returned. Call log_daily_contact or record_milestone only when the learner tells you "
    "about English they met outside class or a moment when they understood something. Never invent phrases, "
    "notes or progress, and never ask the learner for an account id: the sign-in identifies them.")
SECURITY = {"securitySchemes": [{"type": "oauth2", "scopes": [SCOPE]}]}
READ = ToolAnnotations(readOnlyHint=True, destructiveHint=False, openWorldHint=False)
ADD = ToolAnnotations(readOnlyHint=False, destructiveHint=False, openWorldHint=False, idempotentHint=True)


class Phrase(BaseModel):
    n: int
    en: str
    es: str
    say: str = Field(description="How a Spanish speaker would read the English aloud. For the screen, not to be spoken.")


class ReviewPhrase(BaseModel):
    id: str
    en: str
    es: str


class Word(BaseModel):
    en: str
    es: str


class LastClass(BaseModel):
    title_es: str
    result_es: str | None = None
    comment_es: str | None = None


class Contact(BaseModel):
    date: str
    what: str
    understood: str
    title: str | None = None


class NextClass(BaseModel):
    status: Literal["ready", "no_class"]
    learner_name: str
    say_to_start: str
    say_to_finish: str
    message_es: str | None = Field(None, description="What to tell the learner when no class is ready.")
    lesson_id: str | None = None
    first_class: bool | None = None
    class_number: int | None = Field(None, description="Which class of the learner's course this is, from 1.")
    level: str | None = None
    class_label_es: str | None = None
    last_class: LastClass | None = None
    review: list[ReviewPhrase] = []
    phrases: list[Phrase] = []
    words: list[Word] = []
    allowed_english: list[str] = Field([], description="The only English sentences the tutor may say in this class.")
    recent_contact: list[Contact] = []


class NoteSaved(BaseModel):
    saved: bool
    already_saved: bool
    understood: int
    of: int
    suggest_repeat: bool
    message_es: str


class ContactSaved(BaseModel):
    saved: bool
    date: str
    days_this_week: int
    message_es: str


class MilestoneSaved(BaseModel):
    saved: bool
    total: int
    message_es: str


class LearnerProfile(BaseModel):
    id: str
    name: str | None = None


def _result(data, text):
    """Text for the model plus structured data. A refusal (classes.ClassError) is raised instead: the SDK
    returns it as an isError result whose text carries the code and the explanation."""
    data = {k: v for k, v in data.items() if v is not None}
    return CallToolResult(content=[TextContent(type="text", text=text)], structuredContent=data)


def build_server(store, lessons=None, *, key=DEV_KEY, resource_url="http://127.0.0.1:3000/mcp",
                 issuer_url="http://127.0.0.1:3000", dev_account=None, host="127.0.0.1", port=3000, log_level="INFO",
                 rules_in_result=False):
    """`issuer_url` is the site's future authorization server. `dev_account` turns auth off for one learner.

    `rules_in_result` is for a trial where the server is connected as a bare custom MCP server, which carries no
    skill: get_next_class then appends the spoken-class skill's instructions to its text.
    """
    lessons = lessons or Lessons()
    rules = "\n\nHow to run this class:\n" + SKILL.read_text(encoding="utf-8").split("---\n", 2)[2] \
        if rules_in_result else ""
    auth = {} if dev_account else {
        "token_verifier": SiteTokenVerifier(key, resource_url),
        "auth": AuthSettings(issuer_url=issuer_url, resource_server_url=resource_url, required_scopes=[SCOPE],
                             validate_token_resource=True)}
    server = FastMCP("tu-ingles-classes", instructions=INSTRUCTIONS, host=host, port=port, log_level=log_level,
                     stateless_http=True, json_response=True, **auth)

    def who():
        return account_id(dev_account)

    @server.tool(
        title="Get today's spoken class",
        description="Use this when the learner greets their English teacher or asks to start, continue or "
                    "repeat their spoken class. Returns who the learner is, which class this is, what the last "
                    "class covered and how it went, the phrases to review, today's new phrases and the only "
                    "English sentences allowed in this class. Reads only; changes nothing.",
        annotations=READ, meta=SECURITY)
    def get_next_class() -> Annotated[CallToolResult, NextClass]:
        c = classes.next_class(store, lessons, who())
        text = (f"Class ready for {c['learner_name']}: {c['class_label_es']}. Review {len(c['review'])} "
                f"phrases, then teach {len(c['phrases'])} new ones." if c["status"] == "ready"
                else f"No class is ready. Tell the learner, in Spanish: {c['message_es']}")
        return _result(c, text + (rules if c["status"] == "ready" else ""))

    @server.tool(
        title="Save the class note",
        description="Use this once, when the learner says they want to finish the spoken class or the class "
                    "ends. Saves the tutor's judgement of the class on the learner's account on the site, where "
                    "it appears as progress and shapes the next class. 'Understood' means the tutor understood "
                    "the phrase without helping; it is not a mark for accent. Saving the same note twice "
                    "changes nothing; a class that already has a different note is left as it is.",
        annotations=ADD, meta=SECURITY)
    def save_class_note(
        lesson_id: Annotated[str, Field(description="The lesson_id that get_next_class returned.", max_length=40)],
        understood: Annotated[list[int], Field(description="Numbers (1 to 5) of today's phrases the tutor "
                                                           "understood without helping.", max_length=5)],
        to_review: Annotated[list[int], Field(description="Numbers (1 to 5) of today's phrases the tutor did "
                                                          "not understand or had to help with.", max_length=5)],
        comprehension: Annotated[Literal["buena", "regular", "baja"],
                                 Field(description="Whether the learner followed the class and knew what the "
                                                   "phrases meant.")],
        words_to_review: Annotated[list[str], Field(description="English words to practise, at most 9.",
                                                    max_length=9)] = [],
        comment_es: Annotated[str, Field(description="One kind, specific sentence in Spanish about how the "
                                                     "class went. No personal details beyond the class.",
                                         max_length=200)] = "",
    ) -> Annotated[CallToolResult, NoteSaved]:
        r = classes.save_class_note(store, who(), lesson_id, understood, to_review, comprehension,
                                        words_to_review, comment_es)
        return _result(r, "Saved. Tell the learner, in Spanish: " + r["message_es"])

    @server.tool(
        title="Log contact with English",
        description="Use this when the learner says they listened to, watched, played or talked in English "
                    "outside class today or yesterday, and wants it counted. Adds one entry to their log on "
                    "the site. Do not use it for the class itself.",
        annotations=ADD, meta=SECURITY)
    def log_daily_contact(
        what: Annotated[Literal["song", "video", "audio", "game", "conversation"],
                        Field(description="The kind of contact.")],
        understood: Annotated[Literal["nada", "algo", "harto"],
                              Field(description="How much the learner says they understood.")],
        title: Annotated[str, Field(description="Optional: the song, show or game, as the learner named it.",
                                    max_length=80)] = "",
        day: Annotated[Literal["today", "yesterday"], Field(description="When it happened.")] = "today",
    ) -> Annotated[CallToolResult, ContactSaved]:
        r = classes.log_daily_contact(store, who(), what, understood, title, day)
        return _result(r, "Saved. Tell the learner, in Spanish: " + r["message_es"])

    @server.tool(
        title="Record a moment of understanding",
        description="Use this when the learner tells you about a moment when they understood English without "
                    "trying (a word in a song, a sign, a line in a video, something overheard, a joke) and "
                    "agrees to keep it. Saves it in their own words on the site.",
        annotations=ADD, meta=SECURITY)
    def record_milestone(
        text_es: Annotated[str, Field(description="What happened, in the learner's own words, in Spanish.",
                                      min_length=1, max_length=200)],
        kind: Annotated[Literal["song_word", "sign_or_menu", "video_sentence", "overheard", "joke", "other"],
                        Field(description="The closest kind of moment.")] = "other",
    ) -> Annotated[CallToolResult, MilestoneSaved]:
        r = classes.record_milestone(store, who(), text_es, kind)
        return _result(r, "Saved. Tell the learner, in Spanish: " + r["message_es"])

    @server.tool(
        title="Who is signed in",
        description="Returns the stable id and first name of the learner whose account is connected. ChatGPT "
                    "uses it to label the connection; it is not needed to run a class.",
        annotations=READ, meta={**SECURITY, "openai/profile": True})
    def get_learner_profile() -> Annotated[CallToolResult, LearnerProfile]:
        p = classes.learner_identity(store, who())
        return _result(p, json.dumps(p, separators=(",", ":"), ensure_ascii=False))

    return server


def demo_store():
    """Two learners: Camila is about to take her second class, Pedro signed in and has done nothing yet."""
    store = MemoryStore()
    seed_account(store, "camila", "Camila", "g-demo-1", profile={
        "name": "Camila", "level": "cero", "about": "Soy enfermera en Valparaíso.", "xp": 40, "lessons": 2,
        "facts": [],
        "classes": [
            {"lesson": "daily-life-1", "date": "2026-12-01", "values": {"time": {"en": "seven", "es": "siete", "say": "SE-ven"},
                        "place": {"en": "a hospital", "es": "un hospital", "say": "a JOS-pi-tal"}},
             "note": {"ok": [1, 2, 3, 5], "review": [4], "comprehension": "buena", "words": ["work"],
                      "comment": "Dijiste muy claro a qué hora te levantas.", "source": "plugin"}},
            {"lesson": "daily-life-2", "date": "2026-12-03", "values": {"time": {"en": "one", "es": "una", "say": "uan"},
                        "who": {"en": "my sister", "es": "mi hermana", "say": "mai SIS-ter"}}}],
        "contact": [{"date": "2026-12-02", "what": "song", "understood": "algo", "title": "Yellow"}]})
    seed_account(store, "pedro", "Pedro", "g-demo-2")
    return store


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--token", metavar="ACCOUNT", help="print a bearer token for a demo learner and exit")
    ap.add_argument("--no-auth", metavar="ACCOUNT", help="serve without auth as this demo learner")
    args = ap.parse_args()
    port = int(os.environ.get("ROE_MCP_PORT", "3000"))
    key = os.environ.get("ROE_MCP_KEY", DEV_KEY)
    resource = os.environ.get("ROE_MCP_RESOURCE_URL", f"http://127.0.0.1:{port}/mcp")
    if args.token:
        print(mint_access_token(args.token, key.encode(), resource))
        return
    build_server(demo_store(), key=key, resource_url=resource,
                 issuer_url=os.environ.get("ROE_MCP_ISSUER_URL", f"http://127.0.0.1:{port}"),
                 dev_account=args.no_auth, port=port,
                 rules_in_result=os.environ.get("ROE_MCP_RULES_IN_RESULT") == "1").run(transport="streamable-http")


if __name__ == "__main__":
    main()
