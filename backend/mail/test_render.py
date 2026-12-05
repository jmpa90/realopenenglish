"""The template renderer. Run: python3 -m unittest discover -s backend/mail -t backend"""
import unittest

from mail.render import escape, render


class Render(unittest.TestCase):
    def test_variables_are_escaped_in_html_and_not_in_text(self):
        self.assertEqual(render("<p>{{x}}</p>", {"x": "<b>&\"'"}), "<p>&lt;b&gt;&amp;&quot;&#39;</p>")
        self.assertEqual(render("{{x}}", {"x": "<b>"}, html=False), "<b>")
        self.assertEqual(render("{{{x}}}", {"x": "<b>"}), "<b>")
        self.assertEqual(render("{{x}}", {"x": None}), "")

    def test_sections(self):
        ctx = {"items": [{"n": 1}, {"n": 2}], "d": {"a": "A"}, "yes": True, "no": False, "empty": [], "s": "hi"}
        self.assertEqual(render("{{#items}}[{{n}}]{{/items}}", ctx), "[1][2]")
        self.assertEqual(render("{{#d}}{{a}}{{/d}}", ctx), "A")
        self.assertEqual(render("{{#yes}}y{{/yes}}{{#no}}n{{/no}}{{#empty}}e{{/empty}}", ctx), "y")
        self.assertEqual(render("{{^no}}not{{/no}}{{^yes}}x{{/yes}}{{^empty}}none{{/empty}}", ctx), "notnone")
        self.assertEqual(render("{{#s}}{{s}}!{{/s}}", ctx), "hi!")
        self.assertEqual(render("{{#items}}{{n}}{{s}}{{/items}}", ctx), "1hi2hi")   # outer names stay visible

    def test_dotted_names_current_item_and_partials(self):
        self.assertEqual(render("{{a.b.c}}", {"a": {"b": {"c": "deep"}}}), "deep")
        self.assertEqual(render("{{#xs}}<{{.}}>{{/xs}}", {"xs": ["a", "<"]}), "<a><&lt;>")
        self.assertEqual(render("{{> p}}", {"n": "N"}, {"p": "({{n}})"}), "(N)")

    def test_comments_and_standalone_lines(self):
        self.assertEqual(render("a\n{{! note }}\n{{#xs}}\n- {{.}}\n{{/xs}}\nb\n", {"xs": [1, 2]}), "a\n- 1\n- 2\nb\n")

    def test_strict(self):
        with self.assertRaises(KeyError):
            render("{{nope}}", {})
        with self.assertRaises(KeyError):
            render("{{a.nope}}", {"a": {}})
        with self.assertRaises(KeyError):
            render("{{> nope}}", {})
        with self.assertRaises(ValueError):
            render("{{#a}}x", {"a": 1})
        with self.assertRaises(ValueError):
            render("{{#a}}x{{/b}}", {"a": 1})
        with self.assertRaises(ValueError):
            render("x{{/a}}", {})

    def test_escape(self):
        self.assertEqual(escape("Tomás & <Ana>"), "Tomás &amp; &lt;Ana&gt;")


if __name__ == "__main__":
    unittest.main()
