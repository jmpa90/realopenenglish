"""Every email: the previews are the snapshots, and what each must hold (headers, links, no tracking, text part)."""
import email
import email.policy
import re
import time
import unittest

from mail import config, links, messages, mime, owner, preview, prefs

CFG = config.MailConfig("https://site.test", b"k" * 32, "Ya Entendí <hola@ejemplo.cl>", "owner@ejemplo.cl")


def learner_messages():
    d = prefs.clean_digest({"ph": [{"en": "I like <b>bees</b>.", "es": "Me gustan & las abejas.", "say": "ai laik bis",
                                    "a": "k1/0abc123def4"}], "days": 2, "name": "Ana"}, time.time())
    return [messages.confirm(CFG, "a1", "ana@ejemplo.cl", {"weekly": True, "ready": False, "news": True}, "nn", "Ana"),
            messages.ready(CFG, "a1", "Ana", "Huerta", "🌱", "la huerta"),
            messages.weekly(CFG, "a1", d, "Ana"),
            messages.monthly(CFG, "a1", preview.issue("2026-12"))]


class Previews(unittest.TestCase):
    def test_previews_are_up_to_date(self):
        """preview/emails/ is the snapshot of every email: a template change must rebuild it (preview.py)."""
        self.assertEqual(preview.main(["--check"]), 0)

    def test_previews_are_not_indexed(self):
        for name, body in preview.build().items():
            if name.endswith(".html"):
                self.assertIn('<meta name="robots" content="noindex, nofollow">', body, name)


class Content(unittest.TestCase):
    def test_learner_emails_carry_one_click_unsubscribe(self):
        for m in learner_messages():
            unsub = re.fullmatch(r"<(https://site\.test/api/mail/unsubscribe\?[^>]+)>", m.headers["List-Unsubscribe"]).group(1)
            self.assertEqual(m.headers["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click")
            self.assertIn(unsub.replace("&", "&amp;"), m.html, m.kind)
            self.assertIn(unsub, m.text, m.kind)
            self.assertIn("/api/mail/prefs?", m.text, m.kind)
            q = dict(x.split("=") for x in unsub.split("?")[1].split("&"))
            self.assertEqual(links.read(CFG, "unsub", q), "a1")

    def test_list_of_each_unsubscribe_link(self):
        want = {"confirm": "all", "ready": "ready", "weekly": "weekly", "monthly": "news"}
        for m in learner_messages():
            self.assertIn(f"l={want[m.kind]}&", m.headers["List-Unsubscribe"])

    def test_no_tracking_and_only_our_own_images(self):
        for m in learner_messages() + [owner.note(CFG, "Ya Entendí: x", "y")]:
            for src in re.findall(r'<img[^>]*src="([^"]+)"', m.html):
                self.assertTrue(src.startswith("https://site.test/assets/email/") and src.endswith(".png"), src)
            for img in re.findall(r"<img[^>]*>", m.html):
                self.assertIn('alt=""', img)
                self.assertNotRegex(img, r'width="1"|height="1"')
            for url in re.findall(r'(?:href|src)="([^"]+)"', m.html):
                self.assertTrue(url.startswith("https://site.test/"), url)
                self.assertNotIn("utm_", url)
            self.assertNotIn("<script", m.html)

    def test_learner_text_is_escaped(self):
        weekly = learner_messages()[2]
        self.assertIn("I like &lt;b&gt;bees&lt;/b&gt;.", weekly.html)
        self.assertIn("Me gustan &amp; las abejas.", weekly.html)
        self.assertIn("I like <b>bees</b>.", weekly.text)

    def test_weekly_has_audio_links_and_the_learner_name(self):
        weekly = learner_messages()[2]
        self.assertIn("https://site.test/audio/k1/f/0abc123def4-n.mp3", weekly.html)
        self.assertIn("Escuchar: https://site.test/audio/k1/f/0abc123def4-n.mp3", weekly.text)
        self.assertIn("Ana, esto ya lo dices en inglés", weekly.html)
        self.assertIn('lang="en"', weekly.html)

    def test_weekly_words_for_a_quiet_week(self):
        old = {"ph": [{"en": "Hi."}], "days": 5, "at": time.time() - 30 * 86400}
        self.assertIn("no alcanzaste a practicar", messages.weekly(CFG, "a1", old).text)
        one = {"ph": [{"en": "Hi."}], "days": 1, "at": time.time()}
        self.assertIn("practicaste un día", messages.weekly(CFG, "a1", one).text)

    def test_accessible_spanish_layout(self):
        for m in learner_messages():
            self.assertIn('<html lang="es"', m.html)
            self.assertIn('<meta name="color-scheme" content="light dark">', m.html)
            self.assertIn("prefers-color-scheme: dark", m.html)
            self.assertIn('role="presentation"', m.html)
            self.assertIn("<h1", m.html)
            self.assertEqual(m.html.count("<h1"), 1)
            self.assertNotIn('role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100', m.html)

    def test_confirm_lists_only_what_was_chosen(self):
        m = learner_messages()[0]
        self.assertIn("Ánimo semanal", m.text)
        self.assertIn("Boletín mensual", m.text)
        self.assertNotIn("Tus clases propias", m.text)
        self.assertIn("/api/mail/confirm?a=a1&n=nn", m.text)

    def test_owner_email_keeps_the_text_and_has_no_unsubscribe(self):
        m = owner.note(CFG, "Ya Entendí: la clave", "Línea uno.\n\nLínea dos.")
        self.assertEqual(m.text, "Línea uno.\n\nLínea dos.\n")
        self.assertEqual(m.headers, {})
        self.assertIn("Línea dos.", m.html)


class Mime(unittest.TestCase):
    def test_raw_message(self):
        m = learner_messages()[2]
        raw = mime.build(m, CFG.sender, "ana@ejemplo.cl", reply_to="ayuda@ejemplo.cl", now=0)
        self.assertTrue(all(len(line) <= 998 for line in raw.split(b"\r\n")))
        self.assertNotIn(b"Bcc", raw)
        parsed = email.message_from_bytes(raw, policy=email.policy.default)
        self.assertEqual(parsed["List-Unsubscribe"], m.headers["List-Unsubscribe"])
        self.assertEqual(parsed["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click")
        self.assertEqual(parsed["Reply-To"], "ayuda@ejemplo.cl")
        self.assertEqual(parsed["Subject"], m.subject)
        self.assertTrue(parsed["Message-ID"].endswith("@ejemplo.cl>"))
        self.assertEqual(parsed.get_content_type(), "multipart/alternative")
        parts = [p.get_content_type() for p in parsed.iter_parts()]
        self.assertEqual(parts, ["text/plain", "text/html"])   # plain first: the richest part goes last
        self.assertEqual(parsed.get_body(("plain",)).get_content().replace("\r\n", "\n"), m.text)


if __name__ == "__main__":
    unittest.main()
