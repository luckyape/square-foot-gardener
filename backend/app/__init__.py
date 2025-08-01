"""Backend application package.

This module also aliases itself to the top-level ``app`` package to simplify
absolute imports like ``from app.dependencies import get_session`` as required
by the project conventions.
"""

import sys as _sys

# Make ``import app`` resolve to this package as well as ``backend.app``.
_sys.modules.setdefault("app", _sys.modules[__name__])
