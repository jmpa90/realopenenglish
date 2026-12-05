"""Where the problems go: errors fail the run, pending ones wait for a lesson not written yet, warnings are
questions for the author and never fail it."""


class Report:
    def __init__(self):
        self.errors, self.pending, self.warnings = [], [], []

    def add(self, where, msg):
        self.errors.append(f"{where}: {msg}")

    def wait(self, where, msg):
        self.pending.append(f"{where}: {msg}")

    def warn(self, where, msg):
        self.warnings.append(f"{where}: {msg}")


class VariantReport:
    """Collects the problems of a lesson as one gate answer gets it, marked with that answer."""
    def __init__(self, rep, vid):
        self.rep, self.vid = rep, vid

    def add(self, where, msg):
        self.rep.add(f"[variant {self.vid}] {where}", msg)

    def wait(self, where, msg):
        self.rep.wait(f"[variant {self.vid}] {where}", msg)

    def warn(self, where, msg):
        self.rep.warn(f"[variant {self.vid}] {where}", msg)
