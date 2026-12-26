import os

basedir = os.path.abspath(os.path.dirname(__file__))


class Config:
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL", f"sqlite:///{os.path.join(basedir, 'tasks.db')}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    API_KEY = os.environ.get("API_KEY", "dev-key-change-me")
