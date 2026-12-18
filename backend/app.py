import sqlite3
from flask import Flask, jsonify,request
from flask_cors import CORS
from werkzeug.security import generate_password_hash
from werkzeug.security import check_password_hash
from flask_jwt_extended import JWTManager, create_access_token
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    jwt_required,
    get_jwt_identity
)
import os
import secrets
import firebase_admin
from firebase_admin import credentials
from firebase_admin import auth as firebase_auth


# Create Flask application
app = Flask(__name__)

# Allow React frontend to connect
CORS(app)

app.config["JWT_SECRET_KEY"] = os.environ.get("JWT_SECRET_KEY")
jwt = JWTManager(app)

# Initialize Firebase Admin SDK
firebase_key_path = os.path.join(
    os.path.dirname(__file__),
    "firebase-service-account.json"
)

if not firebase_admin._apps:
    cred = credentials.Certificate(firebase_key_path)
    firebase_admin.initialize_app(cred)

# Initialize SQLite database
def init_db():
    conn = sqlite3.connect("planner.db")
    cursor = conn.cursor()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            date TEXT,
            time TEXT,
            priority TEXT,
            category TEXT,
            completed INTEGER DEFAULT 0
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
        
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    """)
        # Add Firebase UID column for social login
    cursor.execute("PRAGMA table_info(users)")
    columns = [column[1] for column in cursor.fetchall()]

    if "firebase_uid" not in columns:
        cursor.execute(
            "ALTER TABLE users ADD COLUMN firebase_uid TEXT"
        )

    cursor.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS idx_users_firebase_uid
        ON users(firebase_uid)
    """)

    cursor.execute("PRAGMA table_info(tasks)")
    columns = [column[1] for column in cursor.fetchall()]

    if "user_id" not in columns:
        cursor.execute("ALTER TABLE tasks ADD COLUMN user_id INTEGER")

    # Assign existing tasks to the first registered user
    cursor.execute("""
        UPDATE tasks
        SET user_id = (SELECT id FROM users ORDER BY id LIMIT 1)
        WHERE user_id IS NULL
    """)

    conn.commit()
    conn.close()
 
init_db()

@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json()

    name = data.get("name")
    email = data.get("email")
    password = data.get("password")

    if not name or not email or not password:
        return jsonify({"error": "All fields are required"}), 400

    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400

    hashed_password = generate_password_hash(password)

    conn = sqlite3.connect("planner.db")
    cursor = conn.cursor()

    try:
        cursor.execute(
            "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
            (name, email, hashed_password)
        )
        conn.commit()

    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"error": "Email already registered"}), 409

    conn.close()

    return jsonify({
        "message": "Registration successful"
    }), 201

@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json()

    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    conn = sqlite3.connect("planner.db")
    cursor = conn.cursor()

    cursor.execute(
        "SELECT id, name, password FROM users WHERE email = ?",
        (email,)
    )

    user = cursor.fetchone()
    conn.close()

    if not user or not check_password_hash(user[2], password):
        return jsonify({"error": "Invalid email or password"}), 401

    access_token = create_access_token(identity=str(user[0]))

    return jsonify({
        "message": "Login successful",
        "access_token": access_token,
        "user": {
            "id": user[0],
            "name": user[1],
            "email": email
        }
    }), 200


@app.route("/api/firebase-login", methods=["POST"])
def firebase_login():
    data = request.get_json() or {}
    id_token = data.get("id_token")

    if not id_token:
        return jsonify({"error": "Firebase token is required"}), 400

    try:
        decoded_token = firebase_auth.verify_id_token(id_token)

        firebase_uid = decoded_token["uid"]
        email = decoded_token.get("email")
        name = decoded_token.get("name") or "Planner User"
        email_verified = decoded_token.get("email_verified", False)

        if not email:
            return jsonify({
                "error": "Your Google or GitHub account must provide an email address."
            }), 400

        conn = sqlite3.connect("planner.db")
        cursor = conn.cursor()

        # Check whether this Firebase user already exists
        cursor.execute(
            "SELECT id, name, email FROM users WHERE firebase_uid = ?",
            (firebase_uid,)
        )
        user = cursor.fetchone()

        if not user:
            # Check whether an email/password account already exists
            cursor.execute(
                "SELECT id, name, email FROM users WHERE email = ?",
                (email,)
            )
            existing_user = cursor.fetchone()

            if existing_user:
                if not email_verified:
                    conn.close()
                    return jsonify({
                        "error": "Verify your email before linking this account."
                    }), 403

                user_id = existing_user[0]

                cursor.execute(
                    "UPDATE users SET firebase_uid = ? WHERE id = ?",
                    (firebase_uid, user_id)
                )

                user = existing_user

            else:
                # Generate an unusable random password for social accounts
                random_password = secrets.token_urlsafe(32)
                hashed_password = generate_password_hash(random_password)

                cursor.execute("""
                    INSERT INTO users
                    (name, email, password, firebase_uid)
                    VALUES (?, ?, ?, ?)
                """, (name, email, hashed_password, firebase_uid))

                user_id = cursor.lastrowid
                user = (user_id, name, email)

        conn.commit()
        conn.close()

        access_token = create_access_token(identity=str(user[0]))

        return jsonify({
            "message": "Social login successful",
            "access_token": access_token,
            "user": {
                "id": user[0],
                "name": user[1],
                "email": user[2]
            }
        }), 200

    except Exception as e:
        print("FIREBASE LOGIN ERROR:", repr(e))

        return jsonify({
            "error": "Firebase authentication failed. Please try again."
        }), 401


# API to get all tasks
@app.route("/api/tasks", methods=["GET"])
@jwt_required()
def get_tasks():
    user_id = get_jwt_identity()

    conn = sqlite3.connect("planner.db")
    conn.row_factory = sqlite3.Row

    tasks = conn.execute(
        "SELECT * FROM tasks WHERE user_id = ?", (user_id,)
    ).fetchall()

    conn.close()

    return jsonify([dict(task) for task in tasks])


# API to add a new task
@app.route("/api/tasks", methods=["POST"])
@jwt_required()
def add_task():
    user_id = get_jwt_identity()
    data = request.get_json()

    if not data or not data.get("name"):
        return jsonify({"error": "Task name is required"}), 400

    conn = sqlite3.connect("planner.db")

    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO tasks (name, date, time, priority, category, user_id)
    VALUES (?, ?, ?, ?, ?, ?)
""", (
    data.get("name"),
    data.get("date"),
    data.get("time"),
    data.get("priority"),
    data.get("category"),
    user_id
))

    conn.commit()
    task_id = cursor.lastrowid
    conn.close()

    return jsonify({
        "message": "Task added successfully!",
        "id": task_id
    }), 201


# API to update an existing task
@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
@jwt_required()
def update_task(task_id):
    user_id = get_jwt_identity()    
    data = request.get_json()

    conn = sqlite3.connect("planner.db")

    cursor = conn.execute("""
        UPDATE tasks
        SET name = ?,
            date = ?,
            time = ?,
            priority = ?,
            category = ?,
            completed = ?
        WHERE id = ?
        AND user_id = ?
    """, (
        data["name"],
        data.get("date", ""),
        data.get("time", ""),
        data.get("priority", "Medium"),
        data.get("category", "Study"),
        int(data.get("completed", 0)),
        task_id,
        user_id
    ))

    conn.commit()
    updated = cursor.rowcount
    conn.close()

    if updated == 0:
        return jsonify({"error": "Task not found"}), 404

    return jsonify({"message": "Task updated successfully!"})


# API to delete a task
@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
@jwt_required()
def delete_task(task_id):
    user_id = get_jwt_identity()
    conn = sqlite3.connect("planner.db")

    cursor = conn.execute(
        "DELETE FROM tasks WHERE id = ? AND user_id = ?",
        (task_id, user_id)
    )

    conn.commit()
    deleted = cursor.rowcount
    conn.close()

    if deleted == 0:
        return jsonify({"error": "Task not found"}), 404

    return jsonify({
        "message": "Task deleted successfully!"
    })

# First API route
@app.route("/")
def home():
    return jsonify({
        "message": "Smart Daily Planner API is running!"
    })

# Start backend server
if __name__ == "__main__":
    app.run(debug=True, port=5000)
