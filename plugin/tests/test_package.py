"""The draft plugin package against the documented format and the limits of public submission.

Limits are those of https://developers.openai.com/plugins/deploy/submission.md and
https://developers.openai.com/plugins/deploy/submission-errors.md as read on 3 Dec 2026. The two JSON schemas in
tests/schemas/ were downloaded from agent-plugins.org the same day.
"""
import asyncio
import json
import re
import unittest
from pathlib import Path

import jsonschema

from roe_mcp.server import build_server, demo_store

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / "package"
SCHEMAS = Path(__file__).parent / "schemas"
CATEGORIES = {"Productivity", "Creativity", "Developer Tools", "Business & Operations", "Data & Analytics",
              "Communication", "Education & Research", "Security", "Finance", "Healthcare", "Travel",
              "Entertainment", "Other"}


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def front_matter(path):
    text = path.read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    assert m, f"{path} must start with YAML front matter"
    fields = dict(line.split(": ", 1) for line in m.group(1).splitlines())
    return fields, text[m.end():]


def names_in(schema):
    """Property names and enumerated values anywhere in a JSON schema."""
    out = set()
    if isinstance(schema, dict):
        out |= set(schema.get("properties", {})) | {v for v in schema.get("enum", []) if isinstance(v, str)}
        for v in schema.values():
            out |= names_in(v)
    elif isinstance(schema, list):
        for v in schema:
            out |= names_in(v)
    return out


class Package(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = load(PACKAGE / "plugin.json")
        cls.openai = cls.manifest["extensions"]["com.openai"]
        cls.ui = cls.openai["interface"]
        cls.mcp = load(PACKAGE / "mcp.json")
        tools = asyncio.run(build_server(demo_store(), dev_account="camila", log_level="WARNING").list_tools())
        cls.tools = {t.name for t in tools}
        cls.known = set(cls.tools)
        for t in tools:
            cls.known |= names_in(t.inputSchema) | names_in(t.outputSchema)

    def test_manifest_matches_the_agent_plugins_schema(self):
        jsonschema.validate(self.manifest, load(SCHEMAS / "plugin.schema.json"))
        self.assertRegex(self.manifest["version"], r"^\d+\.\d+\.\d+$")
        self.assertLessEqual(len(self.manifest["description"]), 1024)

    def test_listing_fits_the_submission_limits(self):
        ui = self.ui
        self.assertLessEqual(len(ui["displayName"]), 30)
        self.assertLessEqual(len(ui["shortDescription"]), 30)
        self.assertLessEqual(len(ui["longDescription"]), 4000)
        self.assertIn(ui["category"], CATEGORIES)
        self.assertLessEqual(len(ui["capabilities"]), 20)
        for url in ("websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"):   # all four: MCP review
            self.assertTrue(ui[url].startswith("https://"), url)
        prompts = ui["defaultPrompt"]
        self.assertLessEqual(len(prompts), 3)
        self.assertEqual(len(set(prompts)), len(prompts))
        for p in prompts:
            self.assertTrue(0 < len(p) <= 128 and "@" not in p and "\n" not in p, p)
        self.assertRegex(ui["brandColor"], r"^#[0-9A-Fa-f]{6}$")
        for lang, t in self.openai["publication"]["translations"].items():
            self.assertLessEqual(len(t["subtitle"]), 30, lang)
            self.assertLessEqual(len(t["description"]), 4000, lang)

    def test_listing_does_not_talk_about_price(self):
        # Plugin guidelines 1.3: no pricing, subscriptions, free trials, discounts or promotions in the listing.
        texts = [self.manifest["description"], self.ui["shortDescription"], self.ui["longDescription"]]
        texts += [v for t in self.openai["publication"]["translations"].values() for v in t.values()]
        for text in texts:
            self.assertNotRegex(text.lower(), r"\b(free|gratis|gratuit\w*|precio|price|pag\w+|subscri\w+|suscri\w+)\b")

    def test_every_referenced_file_is_in_the_package(self):
        for ref in (self.ui["logo"], self.ui["composerIcon"], self.openai["onboardingSkill"]):
            self.assertTrue(ref.startswith("./") and (PACKAGE / ref).is_file(), ref)
        self.assertFalse(list(PACKAGE.rglob(".app.json")) or list(PACKAGE.rglob("hooks.json")))   # not submittable

    def test_review_has_five_positive_and_three_negative_cases_on_real_tools(self):
        cases = self.openai["review"]["test_cases"]
        self.assertEqual((len(cases["positive"]), len(cases["negative"])), (5, 3))
        for c in cases["positive"]:
            self.assertTrue(c["description"] and c["prompt"] and c["expected_behavior"])
            self.assertLessEqual(set(re.split(r",\s*", c["tools_triggered"])), self.tools, c["description"])
        for c in cases["negative"]:
            self.assertTrue(c["description"] and c["prompt"])
        self.assertIs(self.openai["review"]["commerce"], False)

    def test_skills_have_front_matter_and_name_only_what_the_server_has(self):
        skills = sorted(PACKAGE.glob("skills/*/SKILL.md"))
        self.assertEqual([s.parent.name for s in skills], ["get-started", "spoken-class"])
        for path in skills:
            fields, body = front_matter(path)
            self.assertEqual(fields["name"], path.parent.name)
            self.assertTrue(fields["description"].strip())
            # Every `identifier` in a skill is a tool, a field of a tool's input or output, or one of its values.
            named = set(re.findall(r"`([a-z]+(?:_[a-z]+)*)`", body))
            self.assertLessEqual(named, self.known, path)
        _, body = front_matter(PACKAGE / "skills/spoken-class/SKILL.md")
        for tool in self.tools - {"get_learner_profile"}:
            self.assertIn(f"`{tool}`", body)

    def test_a_server_without_the_skill_can_send_its_instructions_with_the_class(self):
        def text(account, **kw):
            server = build_server(demo_store(), dev_account=account, log_level="WARNING", **kw)
            return asyncio.run(server.call_tool("get_next_class", {})).content[0].text
        _, body = front_matter(PACKAGE / "skills/spoken-class/SKILL.md")
        self.assertNotIn("How to run this class", text("camila"))
        self.assertTrue(text("camila", rules_in_result=True).endswith(body))
        self.assertNotIn("How to run this class", text("pedro", rules_in_result=True))   # no class, no rules

    def test_mcp_config_declares_one_remote_server_with_oauth(self):
        servers = self.mcp["mcpServers"]
        self.assertEqual(list(servers), ["classes"])
        server = servers["classes"]
        self.assertEqual(server["type"], "streamable-http")
        self.assertTrue(server["url"].startswith("https://") and server["url"].endswith("/mcp"))
        self.assertNotIn("headers", server)                                   # public submission rejects them
        auth = server["extensions"]["com.openai"]["auth"]
        self.assertEqual((auth["type"], auth["client"]), ("oauth", {"mode": "dcr"}))
        self.assertNotIn("clientId", auth["client"])
        self.assertEqual(auth["baseScopes"], ["classes"])
        dep = (PACKAGE / "skills/spoken-class/agents/openai.yaml").read_text(encoding="utf-8")
        self.assertIn(f'url: "{server["url"]}"', dep)
        self.assertIn('value: "classes"', dep)

    def test_published_mcp_schema_accepts_everything_but_the_openai_auth_block(self):
        # OpenAI's docs put auth under mcpServers.<name>.extensions["com.openai"]; the schema published at
        # agent-plugins.org on 3 Dec 2026 allows only type, url and headers there. Recorded, not resolved:
        # docs/plugin/findings.md, section 7.
        schema = load(SCHEMAS / "mcp.schema.json")
        plain = json.loads(json.dumps(self.mcp))
        del plain["mcpServers"]["classes"]["extensions"]
        jsonschema.validate(plain, schema)
        with self.assertRaises(jsonschema.ValidationError):
            jsonschema.validate(self.mcp, schema)


if __name__ == "__main__":
    unittest.main()
