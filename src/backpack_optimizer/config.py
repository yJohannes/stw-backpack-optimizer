from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

PACKAGE_DIR = Path(__file__).resolve().parent
CATALOG_PATH = PACKAGE_DIR / "data" / "schematics.json"
WEB_DIR = PACKAGE_DIR / "web"


@dataclass(frozen=True)
class Settings:
    host: str = "127.0.0.1"
    port: int = 8000
    reload: bool = False

    @classmethod
    def from_env(cls) -> Settings:
        return cls(
            host=os.getenv("BPO_HOST", cls.host),
            port=int(os.getenv("BPO_PORT", cls.port)),
            reload=os.getenv("BPO_RELOAD", "").lower() in {"1", "true", "yes"},
        )
