# taskapi

quick task tracker api. flask + sqlite.

## run

```
pip install -r requirements.txt
python run.py
```

set `API_KEY` env var or it defaults to `dev-key-change-me`. send it as `X-API-Key` header.

endpoints are under `/api/v1/tasks`, standard CRUD. see routes.py.
