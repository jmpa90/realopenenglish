"""A generated topic says nothing of a life the learner did not describe (generated.py)."""
from ..generated import GENERATED_PREFIX, check_assumed_life
from ..registry import lesson_rule


@lesson_rule(110)
def rule_generated_topic(st):
    rep, where, lesson = st.rep, st.where, st.lesson
    if str(lesson["topic"]).startswith(GENERATED_PREFIX):
        check_assumed_life(rep, where, lesson)
