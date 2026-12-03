"""The server over streamable HTTP on loopback, driven by the MCP SDK's own client, with bearer tokens."""
import json
import socket
import threading
import time
import unittest

import httpx
import uvicorn
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client

from roe_mcp.auth import mint_access_token, site_backend
from roe_mcp.server import build_server, demo_store

KEY = b"test-key"


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class Served(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls):
        cls.port = free_port()
        cls.base = f"http://127.0.0.1:{cls.port}"
        cls.url = cls.base + "/mcp"
        cls.store = demo_store()
        app = build_server(cls.store, key=KEY, resource_url=cls.url, issuer_url="https://site.test",
                           port=cls.port, log_level="WARNING").streamable_http_app()
        cls.uv = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=cls.port, log_level="warning"))
        threading.Thread(target=cls.uv.run, daemon=True).start()
        for _ in range(100):
            if cls.uv.started:
                break
            time.sleep(0.05)

    @classmethod
    def tearDownClass(cls):
        cls.uv.should_exit = True

    def token(self, account="camila", resource=None, **kw):
        return mint_access_token(account, KEY, resource or self.url, **kw)

    async def session(self, fn, account="camila"):
        auth = {"Authorization": "Bearer " + self.token(account)}
        async with httpx.AsyncClient(headers=auth) as http:
            async with streamable_http_client(self.url, http_client=http) as (r, w, _):
                async with ClientSession(r, w) as s:
                    init = await s.initialize()
                    return init if fn is None else await fn(s)

    def post(self, token=None):
        headers = {"content-type": "application/json", "accept": "application/json, text/event-stream"}
        if token:
            headers["authorization"] = "Bearer " + token
        return httpx.post(self.url, headers=headers, json={"jsonrpc": "2.0", "id": 1, "method": "tools/list"})

    # ---------- what ChatGPT discovers ----------
    async def test_tools_carry_the_metadata_the_plugin_docs_ask_for(self):
        tools = {t.name: t for t in (await self.session(lambda s: s.list_tools())).tools}
        self.assertEqual(sorted(tools), ["get_learner_profile", "get_next_class", "log_daily_contact",
                                         "record_milestone", "save_class_note"])
        for name, t in tools.items():
            a = t.annotations
            self.assertTrue(t.title and t.description and t.outputSchema, name)
            for hint in (a.readOnlyHint, a.destructiveHint, a.openWorldHint):
                self.assertIsInstance(hint, bool, name)                      # explicit, never left to defaults
            self.assertEqual((a.destructiveHint, a.openWorldHint), (False, False), name)
            self.assertEqual(a.readOnlyHint, name.startswith("get_"), name)
            self.assertEqual(t.meta["securitySchemes"], [{"type": "oauth2", "scopes": ["classes"]}], name)
        self.assertIs(tools["get_learner_profile"].meta["openai/profile"], True)
        self.assertEqual(tools["get_next_class"].inputSchema.get("properties"), {})
        self.assertEqual(tools["save_class_note"].inputSchema["required"],
                         ["lesson_id", "understood", "to_review", "comprehension"])

    async def test_server_instructions_fit_in_the_first_512_characters(self):
        init = await self.session(None)
        self.assertIn("get_next_class", init.instructions)
        self.assertLessEqual(len(init.instructions), 512)

    # ---------- a whole class ----------
    async def test_a_class_from_welcome_to_note_reaches_the_site(self):
        async def run(s):
            first = await s.call_tool("get_next_class", {})
            c = first.structuredContent
            saved = await s.call_tool("save_class_note", {
                "lesson_id": c["lesson_id"], "understood": [1, 2, 3, 4], "to_review": [5],
                "comprehension": "buena", "words_to_review": ["late"],
                "comment_es": "Recordaste solita las frases de la clase pasada."})
            again = await s.call_tool("save_class_note", {
                "lesson_id": c["lesson_id"], "understood": [1, 2, 3, 4], "to_review": [5],
                "comprehension": "buena", "words_to_review": ["late"],
                "comment_es": "Recordaste solita las frases de la clase pasada."})
            contact = await s.call_tool("log_daily_contact", {"what": "song", "understood": "algo",
                                                              "title": "Here comes the sun"})
            moment = await s.call_tool("record_milestone", {"text_es": "Entendí 'home' en una película.",
                                                            "kind": "video_sentence"})
            after = await s.call_tool("get_next_class", {})
            return first, saved, again, contact, moment, after
        first, saved, again, contact, moment, after = await self.session(run)

        c = first.structuredContent
        self.assertFalse(first.isError)
        self.assertEqual((c["status"], c["learner_name"], c["class_number"]), ("ready", "Camila", 2))
        self.assertIn("Mi tarde", first.content[0].text)
        self.assertEqual(saved.structuredContent["message_es"],
                         "Guardé tu nota: tu profe te entendió 4 de 5 frases. Para repasar: frase 5.")
        self.assertEqual((saved.structuredContent["already_saved"], again.structuredContent["already_saved"]),
                         (False, True))
        self.assertTrue(contact.structuredContent["saved"] and moment.structuredContent["saved"])
        self.assertEqual(after.structuredContent["status"], "no_class")

        # The site's own API, with the learner's cookie session, now returns the note: nothing was copied.
        cfg = site_backend.Config("https://site.test", KEY)
        cookie = site_backend.sign({"sub": "camila"}, KEY, "web", 600)
        me = site_backend.handler({"rawPath": "/api/me", "requestContext": {"http": {"method": "GET"}},
                                   "cookies": [f"roe_session={cookie}"], "headers": {}}, store=self.store, cfg=cfg)
        profile = json.loads(me["body"])["profile"]
        self.assertEqual(me["statusCode"], 200)
        self.assertEqual(profile["classes"][-1]["note"]["ok"], [1, 2, 3, 4])
        self.assertEqual(profile["facts"][0]["es"], "Mi tutor me dijo: Recordaste solita las frases de la clase pasada.")
        self.assertEqual(profile["milestones"][-1]["text"], "Entendí 'home' en una película.")
        self.assertEqual(profile["contact"][-1]["title"], "Here comes the sun")

    async def test_each_token_sees_only_its_own_learner(self):
        r = await self.session(lambda s: s.call_tool("get_next_class", {}), account="pedro")
        self.assertEqual((r.structuredContent["status"], r.structuredContent["learner_name"]), ("no_class", "Pedro"))
        p = await self.session(lambda s: s.call_tool("get_learner_profile", {}), account="pedro")
        self.assertEqual(p.structuredContent, {"id": "pedro", "name": "Pedro"})
        self.assertEqual(json.loads(p.content[0].text), {"id": "pedro", "name": "Pedro"})

    async def test_refusals_come_back_as_tool_errors_the_model_can_read(self):
        r = await self.session(lambda s: s.call_tool("save_class_note", {
            "lesson_id": "daily-life-9", "understood": [1], "to_review": [], "comprehension": "buena"}), "pedro")
        self.assertTrue(r.isError)
        self.assertIn("no_profile: The learner has not set up their profile", r.content[0].text)
        bad = await self.session(lambda s: s.call_tool("log_daily_contact", {"what": "podcast", "understood": "algo"}))
        self.assertTrue(bad.isError)                                         # the schema refuses it before our code

    # ---------- OAuth resource server ----------
    def test_no_token_gets_401_with_the_metadata_pointer(self):
        r = self.post()
        self.assertEqual(r.status_code, 401)
        challenge = r.headers["www-authenticate"]
        self.assertTrue(challenge.startswith("Bearer "))
        self.assertIn(f'resource_metadata="{self.base}/.well-known/oauth-protected-resource/mcp"', challenge)

    def test_protected_resource_metadata_names_the_site_as_authorization_server(self):
        meta = httpx.get(self.base + "/.well-known/oauth-protected-resource/mcp").json()
        self.assertEqual(meta["resource"], self.url)
        self.assertEqual(meta["authorization_servers"], ["https://site.test/"])
        self.assertEqual(meta["scopes_supported"], ["classes"])

    def test_only_tokens_minted_for_this_endpoint_and_scope_are_accepted(self):
        self.assertEqual(self.post(self.token()).status_code, 200)
        web_session = site_backend.sign({"sub": "camila"}, KEY, "web", 600)   # the page's cookie is not a token
        other_resource = self.token(resource="https://elsewhere.test/mcp")
        forged = mint_access_token("camila", b"another-key", self.url)
        expired = self.token(ttl=-10)
        for bad in (web_session, other_resource, forged, expired, "not-a-token"):
            self.assertEqual(self.post(bad).status_code, 401)
        self.assertEqual(self.post(self.token(scopes=("other",))).status_code, 403)


if __name__ == "__main__":
    unittest.main()
