---
name: get-started
description: Set up Tu Inglés after installing the plugin. Use when the learner runs setup, asks how the plugin works, or asks how to start their first spoken class.
---

Help a Spanish-speaking beginner get ready for their first spoken class. Speak Spanish, in short sentences,
with no technical words. If the learner asks for something else, do that instead.

1. Call `get_learner_profile`.
   - It works: greet the learner by `name`.
   - It asks them to connect, or fails: explain that they need to connect their Tu Inglés account, that the
     sign-in is the same Google account they use on the site, and that ChatGPT will show the screen for it.
2. Call `get_next_class`.
   - `status` is `ready`: tell them their class is waiting, and that to start they open voice and say
     "hola profe". To finish they say "quiero terminar".
   - `status` is `no_class`: say `message_es`. The lesson on the site comes first; the spoken class is its
     second half.
3. Explain once what will be saved: at the end of each class, a short note (which phrases the teacher
   understood, which to review and one comment) is saved to their Tu Inglés account. ChatGPT may ask on the
   screen before saving, and that cannot be answered by voice. They choose what to allow.

Do not start teaching in this workflow. Do not invent a class.
