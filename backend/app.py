import os
from functools import wraps
from flask import Flask, request, jsonify, render_template, session
import mysql.connector
from mysql.connector import Error

from db import get_connection, init_db

app = Flask(
    __name__,
    template_folder='../templates',
    static_folder='../static',
)
app.secret_key = os.environ.get('SECRET_KEY', 'dev-secret-change-me')

# Admin credentials (env-configurable)
ADMIN_USER = os.environ.get('ADMIN_USER', 'admin')
ADMIN_PASS = os.environ.get('ADMIN_PASS', 'admin123')
ADMIN_CODE = os.environ.get('ADMIN_CODE', '2026')


def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if not session.get('is_admin'):
            return jsonify({"error": "unauthorized"}), 401
        return f(*args, **kwargs)
    return wrapper


# --------- Pages ----------

@app.route('/')
def home():
    return render_template('index.html')


@app.route('/admin')
def admin():
    return render_template('admin.html')


# --------- Auth ----------

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    username = (data.get('username') or '').strip()
    password = data.get('password') or ''
    code = (data.get('code') or '').strip()

    if username != ADMIN_USER or password != ADMIN_PASS:
        return jsonify({"error": "Invalid username or password"}), 401
    if code != ADMIN_CODE:
        return jsonify({"error": "Invalid admin code"}), 401

    session['is_admin'] = True
    session['username'] = username
    return jsonify({"ok": True, "username": username}), 200


@app.route('/api/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({"ok": True}), 200


@app.route('/api/me', methods=['GET'])
def me():
    return jsonify({
        "authenticated": bool(session.get('is_admin')),
        "username": session.get('username'),
    }), 200


# --------- Posts ----------

@app.route('/posts', methods=['GET'])
def get_posts():
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT id, title, content, created_at FROM posts "
            "ORDER BY created_at DESC, id DESC"
        )
        rows = cursor.fetchall()
        for row in rows:
            if row.get('created_at') is not None:
                row['created_at'] = row['created_at'].isoformat()
        cursor.close()
        conn.close()
        return jsonify(rows), 200
    except Error as e:
        return jsonify({"error": str(e)}), 500


@app.route('/posts', methods=['POST'])
@login_required
def add_post():
    data = request.get_json(silent=True) or {}
    title = (data.get('title') or '').strip()
    content = (data.get('content') or '').strip()
    if not title or not content:
        return jsonify({"error": "title and content are required"}), 400
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "INSERT INTO posts (title, content) VALUES (%s, %s)",
            (title, content),
        )
        conn.commit()
        new_id = cursor.lastrowid
        cursor.execute(
            "SELECT id, title, content, created_at FROM posts WHERE id = %s",
            (new_id,),
        )
        row = cursor.fetchone()
        cursor.close()
        conn.close()
        if row and row.get('created_at') is not None:
            row['created_at'] = row['created_at'].isoformat()
        return jsonify(row), 201
    except Error as e:
        return jsonify({"error": str(e)}), 500


@app.route('/posts/<int:post_id>', methods=['PUT'])
@login_required
def update_post(post_id):
    data = request.get_json(silent=True) or {}
    title = (data.get('title') or '').strip()
    content = (data.get('content') or '').strip()
    if not title or not content:
        return jsonify({"error": "title and content are required"}), 400
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "UPDATE posts SET title = %s, content = %s WHERE id = %s",
            (title, content, post_id),
        )
        conn.commit()
        if cursor.rowcount == 0:
            cursor.close()
            conn.close()
            return jsonify({"error": "post not found"}), 404
        cursor.execute(
            "SELECT id, title, content, created_at FROM posts WHERE id = %s",
            (post_id,),
        )
        row = cursor.fetchone()
        cursor.close()
        conn.close()
        if row and row.get('created_at') is not None:
            row['created_at'] = row['created_at'].isoformat()
        return jsonify(row), 200
    except Error as e:
        return jsonify({"error": str(e)}), 500


@app.route('/posts/<int:post_id>', methods=['DELETE'])
@login_required
def delete_post(post_id):
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM posts WHERE id = %s", (post_id,))
        conn.commit()
        affected = cursor.rowcount
        cursor.close()
        conn.close()
        if affected == 0:
            return jsonify({"error": "post not found"}), 404
        return jsonify({"message": "deleted", "id": post_id}), 200
    except Error as e:
        return jsonify({"error": str(e)}), 500


# --------- Errors ----------

@app.errorhandler(404)
def not_found(_):
    return jsonify({"error": "not found"}), 404


@app.errorhandler(500)
def server_error(_):
    return jsonify({"error": "internal server error"}), 500


if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)
