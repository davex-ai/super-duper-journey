from functools import wraps
from flask import Blueprint, request, jsonify, current_app
from app import db
from app.models import Task

bp = Blueprint("api", __name__)


def require_key(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        key = request.headers.get("X-API-Key")
        if key != current_app.config["API_KEY"]:
            return jsonify({"error": "unauthorized"}), 401
        return f(*args, **kwargs)
    return wrapper


@bp.route("/tasks", methods=["GET"])
@require_key
def list_tasks():
    q = Task.query
    done = request.args.get("done")
    if done is not None:
        q = q.filter_by(done=done.lower() == "true")
    priority = request.args.get("priority", type=int)
    if priority:
        q = q.filter_by(priority=priority)
    page = request.args.get("page", 1, type=int)
    per_page = min(request.args.get("per_page", 20, type=int), 100)
    pag = q.order_by(Task.id).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        "items": [t.to_dict() for t in pag.items],
        "page": page,
        "pages": pag.pages,
        "total": pag.total,
    })


@bp.route("/tasks/<int:task_id>", methods=["GET"])
@require_key
def get_task(task_id):
    task = Task.query.get_or_404(task_id)
    return jsonify(task.to_dict())


@bp.route("/tasks", methods=["POST"])
@require_key
def create_task():
    data = request.get_json(silent=True) or {}
    title = data.get("title")
    if not title:
        return jsonify({"error": "title required"}), 400
    task = Task(
        title=title,
        priority=data.get("priority", 2),
        done=bool(data.get("done", False)),
    )
    db.session.add(task)
    db.session.commit()
    return jsonify(task.to_dict()), 201


@bp.route("/tasks/<int:task_id>", methods=["PUT", "PATCH"])
@require_key
def update_task(task_id):
    task = Task.query.get_or_404(task_id)
    data = request.get_json(silent=True) or {}
    for field in ("title", "done", "priority"):
        if field in data:
            setattr(task, field, data[field])
    db.session.commit()
    return jsonify(task.to_dict())


@bp.route("/tasks/<int:task_id>", methods=["DELETE"])
@require_key
def delete_task(task_id):
    task = Task.query.get_or_404(task_id)
    db.session.delete(task)
    db.session.commit()
    return "", 204


@bp.errorhandler(404)
def not_found(e):
    return jsonify({"error": "not found"}), 404
