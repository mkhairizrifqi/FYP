from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
from mysql.connector.pooling import MySQLConnectionPool
import pickle
import numpy as np
import pandas as pd
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
from transformers import BertTokenizer, BertForSequenceClassification
import torch

app = Flask(__name__)
CORS(app)  # Enable Cross-Origin Resource Sharing

# --- Load models globally ---
print("Loading sentence-transformers embedding model...")
embed_model = SentenceTransformer("all-MiniLM-L6-v2")

print("Loading BERT classifier model and label encoder...")
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PARENT_DIR = os.path.dirname(BASE_DIR)

UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

tokenizer = BertTokenizer.from_pretrained(os.path.join(PARENT_DIR, "bert_project_classifier"))
model_cls = BertForSequenceClassification.from_pretrained(os.path.join(PARENT_DIR, "bert_project_classifier"))

with open(os.path.join(PARENT_DIR, "label_encoder.pkl"), "rb") as f:
    le = pickle.load(f)
label_map = dict(enumerate(le.classes_))

# --- Database Connection Pool ---
db_config = {
    "host": "localhost",
    "user": "root",
    "password": "",
    "database": "fyp_db"
}
db_pool = MySQLConnectionPool(pool_name="fyp_pool", pool_size=10, **db_config)

def get_db_connection():
    return db_pool.get_connection()

vocab_set = set()

def build_vocabulary():
    global vocab_set
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT title FROM project WHERE status = 'previous'")
        rows = cursor.fetchall()
        cursor.close()
        conn.close()
        
        vocab = set()
        for row in rows:
            words = row['title'].lower().split()
            for w in words:
                clean_w = ''.join([c for c in w if c.isalnum()])
                if clean_w:
                    vocab.add(clean_w)
                    
        common_words = {"a", "an", "the", "and", "or", "but", "if", "then", "else", "using", "for", "with", "system", "application", "based", "via", "to", "in", "on", "at", "by", "from", "of", "fyp", "project"}
        vocab.update(common_words)
        vocab_set = vocab
        print(f"Vocabulary built with {len(vocab_set)} words.")
    except Exception as e:
        print("Error building vocabulary:", e)

def validate_title_text(title_text):
    words = title_text.lower().split()
    if not words:
        return False, "Title is empty."
        
    if not vocab_set:
        build_vocabulary()
        
    unknown_words = []
    for w in words:
        clean_w = ''.join([c for c in w if c.isalnum()])
        if not clean_w:
            continue
        if clean_w.isdigit():
            continue
        if len(clean_w) <= 2:
            continue
        if clean_w in vocab_set:
            continue
            
        has_vowel = any(v in clean_w for v in "aeiouy")
        if not has_vowel:
            unknown_words.append(w)
            continue
            
        has_repeats = any(clean_w[i] == clean_w[i+1] == clean_w[i+2] for i in range(len(clean_w) - 2)) if len(clean_w) >= 3 else False
        if has_repeats:
            unknown_words.append(w)
            continue
            
        unknown_words.append(w)
        
    if len(unknown_words) > 0:
        for uw in unknown_words:
            clean_uw = ''.join([c for c in uw if c.isalnum()])
            has_vowel = any(v in clean_uw for v in "aeiouy")
            has_repeats = any(clean_uw[i] == clean_uw[i+1] == clean_uw[i+2] for i in range(len(clean_uw) - 2)) if len(clean_uw) >= 3 else False
            if not has_vowel or has_repeats or len(clean_uw) > 20:
                return False, f"Detected gibberish/invalid word in title: '{uw}'"
                
        pct_unknown = len(unknown_words) / len(words)
        if pct_unknown > 0.35:
            return False, f"Title contains unrecognized words: {', '.join(unknown_words)}. Please check for spelling mistakes."
            
    return True, None

@app.route('/api/status', methods=['GET'])
def status():
    try:
        conn = get_db_connection()
        conn.close()
        return jsonify({"status": "ok", "message": "Backend server is running and database is connected"})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

def sync_supervisor_loads(cursor):
    try:
        cursor.execute("""
            UPDATE supervisors s
            LEFT JOIN (
                SELECT supervisor_id, COUNT(*) as load_count 
                FROM matches 
                WHERE status = 'accepted' AND student_confirmed = 1 
                GROUP BY supervisor_id
            ) m ON s.id = m.supervisor_id
            SET s.current_load = COALESCE(m.load_count, 0)
        """)
    except Exception as e:
        print("Error syncing supervisor loads:", e)

@app.route('/api/supervisors', methods=['GET'])
def supervisors():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        sync_supervisor_loads(cursor)
        conn.commit()

        cursor.execute("""
            SELECT s.id, s.name, s.expertise, s.capacity, 
                   COALESCE(m.load_count, 0) as current_load
            FROM supervisors s
            LEFT JOIN (
                SELECT supervisor_id, COUNT(*) as load_count 
                FROM matches 
                WHERE status = 'accepted' AND student_confirmed = 1 
                GROUP BY supervisor_id
            ) m ON s.id = m.supervisor_id
        """)
        res = cursor.fetchall()
        
        for sv in res:
            cursor.execute("""
                SELECT title, project_area
                FROM project
                WHERE status = 'previous' AND supervisor_id = %s
            """, (sv['id'],))
            handled_projects = cursor.fetchall()
            sv['handled_projects'] = handled_projects
            
        cursor.close()
        conn.close()
        return jsonify(res)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/projects', methods=['GET'])
def projects():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT id, title, cleaned_title, student_name, project_area, status, created_at FROM project")
        res = cursor.fetchall()
        # Format created_at to ISO string
        for row in res:
            if row['created_at']:
                row['created_at'] = row['created_at'].isoformat()
        cursor.close()
        conn.close()
        return jsonify(res)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/analytics', methods=['GET'])
def analytics():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT COUNT(*) as count FROM project WHERE status='previous'")
        total_projects = cursor.fetchone()['count']
        cursor.execute("SELECT COUNT(*) as count FROM supervisors")
        total_supervisors = cursor.fetchone()['count']
        cursor.close()
        conn.close()
        return jsonify({
            "total_projects": total_projects,
            "total_supervisors": total_supervisors
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/analyze', methods=['POST'])
def analyze():
    data = request.json or {}
    title = data.get('title')
    student_name = data.get('student_name')
    
    if not title or not student_name:
        return jsonify({"error": "Missing title or student_name"}), 400
        
    is_valid, err_msg = validate_title_text(title)
    if not is_valid:
        return jsonify({"error": err_msg}), 400
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cleaned_title = title.lower().strip()
        
        # 1. Predict Project Area using BERT Classifier
        inputs = tokenizer(cleaned_title, return_tensors="pt", padding="max_length", truncation=True)
        with torch.no_grad():
            outputs = model_cls(**inputs)
        pred_label = outputs.logits.argmax(dim=1).item()
        best_area = label_map[pred_label]
        
        # 2. Generate embedding
        proj_vector = embed_model.encode(cleaned_title).reshape(1, -1)
        
        # 3. Compare with historical projects
        cursor.execute("""
            SELECT p.title, e.vector 
            FROM project p
            LEFT JOIN embeddings e ON p.id = e.project_id
            WHERE p.status = 'previous'
        """)
        past_projects = cursor.fetchall()
        
        similarities = []
        freq_count = 0
        
        for row in past_projects:
            past_title = row["title"].lower().strip()
            if cleaned_title == past_title:
                freq_count += 1
                similarities.append((row["title"], 1.0))
                continue
            
            if row["vector"]:
                try:
                    past_vector = pickle.loads(row["vector"])
                except Exception:
                    past_vector = embed_model.encode(past_title).reshape(1, -1)
            else:
                past_vector = embed_model.encode(past_title).reshape(1, -1)
            
            score = float(cosine_similarity(proj_vector, past_vector)[0][0])
            similarities.append((row["title"], score))
            if score >= 0.8:
                freq_count += 1
                
        # Refined Originality Score based on MAXIMUM similarity
        max_similarity = max([sim for _, sim in similarities]) if similarities else 0
        if max_similarity <= 0.4:
            originality_score = 1.0
        elif max_similarity >= 0.85:
            originality_score = 0.0
        else:
            originality_score = 1.0 - (max_similarity - 0.4) / (0.85 - 0.4)
            
        originality_score = max(0.0, min(originality_score, 1.0))
        freq_score = min(freq_count / 3.0, 1.0)
        
        # 4. Score supervisors whose expertise matches predicted area
        cursor.execute("""
            SELECT s.id, s.name, s.expertise, s.capacity, 
                   COALESCE(m.load_count, 0) as current_load
            FROM supervisors s
            LEFT JOIN (
                SELECT supervisor_id, COUNT(*) as load_count 
                FROM matches 
                WHERE status = 'accepted' AND student_confirmed = 1 
                GROUP BY supervisor_id
            ) m ON s.id = m.supervisor_id
        """)
        supervisors = cursor.fetchall()
        
        lecturers = []
        for sv in supervisors:
            expertise_list = [exp.strip().lower() for exp in sv["expertise"].split(",")]
            if best_area.strip().lower() in expertise_list:
                cap_score = max(0, (sv["capacity"] - sv["current_load"]) / sv["capacity"])
                cap_score = max(0, min(cap_score, 1))
                
                # Corrected weights to penalize similarity
                final_score = ((0.7 * originality_score) +
                               (0.1 * (1.0 - freq_score)) +
                               (0.2 * cap_score)) * 100
                
                lecturers.append({
                    "supervisor_id": sv["id"],
                    "supervisor": sv["name"],
                    "final_score": round(final_score, 1),
                    "expertise": sv["expertise"],
                    "scores": {
                        "originality": round(originality_score * 100, 1),
                        "frequency": round((1.0 - freq_score) * 100, 1),
                        "capacity": round(cap_score * 100, 1)
                    }
                })
        
        lecturers.sort(key=lambda x: x["final_score"], reverse=True)
        best_score = lecturers[0]["final_score"] if lecturers else 0
        
        # Save to database ONLY if best_score >= 50 (Moderate or Strong Match)
        project_id = None
        if best_score >= 50:
            cursor.execute("""
                SELECT id FROM project 
                WHERE student_name = %s AND cleaned_title = %s AND status = 'proposed'
            """, (student_name, cleaned_title))
            existing_proj = cursor.fetchone()
            
            if existing_proj:
                project_id = existing_proj['id']
            else:
                cursor.execute("""
                    INSERT INTO project (title, cleaned_title, student_name, status, project_area)
                    VALUES (%s, %s, %s, %s, %s)
                """, (title, cleaned_title, student_name, "proposed", best_area))
                conn.commit()
                project_id = cursor.lastrowid
                
                cursor.execute(
                    "INSERT INTO embeddings (project_id, vector) VALUES (%s, %s)",
                    (project_id, pickle.dumps(proj_vector))
                )
                conn.commit()
                
        if best_score >= 80:
            match_status = "Strong Match"
        elif best_score >= 50:
            match_status = "Moderate Match"
        else:
            match_status = "Weak Match"
            
        similarities.sort(key=lambda x: x[1], reverse=True)
        suggested_titles = [{"title": t, "similarity": round(s, 3)} for t, s in similarities[:5]]
        
        cursor.close()
        conn.close()
        
        return jsonify({
            "project_id": project_id,
            "title": title,
            "project_area": best_area,
            "match_status": match_status,
            "warning": None if best_score >= 80 else ("Moderate score detected. You can still proceed, but the supervisor may not accept your proposal due to lower originality." if best_score >= 50 else "Weak score detected. Please choose a more original topic."),
            "indicators": {
                "originality": round(originality_score * 100, 1),
                "frequency": round(freq_score * 100, 1),
                "similarity_avg": round(max_similarity * 100, 1)
            },
            "lecturers": lecturers, # Return ALL lecturers instead of just top 3!
            "suggested_titles": suggested_titles
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

from flask import send_from_directory
from werkzeug.utils import secure_filename

@app.route('/api/uploads/<filename>', methods=['GET'])
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

@app.route('/api/match/submit', methods=['POST'])
def match_submit():
    # Detect multipart/form-data for PDF file uploads
    if request.content_type and 'multipart/form-data' in request.content_type:
        project_id = request.form.get('project_id')
        supervisor_id = request.form.get('supervisor_id')
        file = request.files.get('file')
        
        if not project_id or not supervisor_id or not file or file.filename == '':
            return jsonify({"error": "Missing project_id, supervisor_id, or proposal PDF file"}), 400
            
        if not file.filename.lower().endswith('.pdf'):
            return jsonify({"error": "Only PDF files are allowed"}), 400
            
        try:
            filename = secure_filename(f"proposal_{project_id}_{supervisor_id}_{file.filename}")
            file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(file_path)
            proposal_text = f"/api/uploads/{filename}"
        except Exception as e:
            return jsonify({"error": f"Failed to save PDF: {str(e)}"}), 500
    else:
        data = request.json or {}
        project_id = data.get('project_id')
        supervisor_id = data.get('supervisor_id')
        proposal_text = data.get('proposal_text')
        
        if not project_id or not supervisor_id or not proposal_text:
            return jsonify({"error": "Missing project_id, supervisor_id, or proposal_text"}), 400
            
    # Extract optional scores
    if request.content_type and 'multipart/form-data' in request.content_type:
        final_score_raw = request.form.get('final_score')
        originality_raw = request.form.get('originality_score')
        frequency_raw = request.form.get('frequency_score')
    else:
        final_score_raw = data.get('final_score')
        originality_raw = data.get('originality_score')
        frequency_raw = data.get('frequency_score')

    try:
        final_score = float(final_score_raw) if final_score_raw is not None else 80.0
    except ValueError:
        final_score = 80.0

    try:
        originality_score = float(originality_raw) if originality_raw is not None else None
    except ValueError:
        originality_score = None

    try:
        frequency_score = float(frequency_raw) if frequency_raw is not None else None
    except ValueError:
        frequency_score = None

    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Check if match already exists
        cursor.execute("""
            SELECT id FROM matches 
            WHERE project_id = %s AND supervisor_id = %s
        """, (project_id, supervisor_id))
        existing = cursor.fetchone()
        
        if existing:
            cursor.execute("""
                UPDATE matches 
                SET proposal_text = %s, status = 'recommended', student_confirmed = 0, similarity_score = %s, originality_score = %s, frequency_score = %s
                WHERE id = %s
            """, (proposal_text, final_score, originality_score, frequency_score, existing['id']))
        else:
            cursor.execute("""
                INSERT INTO matches (project_id, supervisor_id, similarity_score, status, proposal_text, student_confirmed, originality_score, frequency_score)
                VALUES (%s, %s, %s, %s, %s, 0, %s, %s)
            """, (project_id, supervisor_id, final_score, "recommended", proposal_text, originality_score, frequency_score))
        
        conn.commit()
        cursor.close()
        conn.close()
        return jsonify({"message": "Proposal submitted successfully", "file_url": proposal_text})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/student/register', methods=['POST'])
def student_register():
    data = request.json or {}
    print("INCOMING REGISTER DATA:", data)
    name = data.get('name')
    student_id = data.get('student_id')
    class_name = data.get('class')
    password = data.get('password')
    
    if not name or not student_id or not class_name or not password:
        return jsonify({"error": "Missing name, student_id, class, or password"}), 400
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Check if student_id already registered
        cursor.execute("SELECT id FROM students WHERE student_id = %s", (student_id,))
        existing = cursor.fetchone()
        if existing:
            cursor.close()
            conn.close()
            return jsonify({"error": "Student ID already registered."}), 400
            
        cursor.execute("""
            INSERT INTO students (name, student_id, class, password)
            VALUES (%s, %s, %s, %s)
        """, (name, student_id, class_name, password))
        conn.commit()
        
        cursor.close()
        conn.close()
        return jsonify({"message": "Registration successful"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/student/login', methods=['POST'])
def student_login():
    data = request.json or {}
    student_id = data.get('student_id')
    password = data.get('password')
    
    if not student_id or not password:
        return jsonify({"error": "Missing student_id or password"}), 400
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT name, student_id, class, password FROM students WHERE student_id = %s", (student_id,))
        student = cursor.fetchone()
        
        cursor.close()
        conn.close()
        
        if not student:
            return jsonify({"error": "Student ID not registered. Please register first."}), 404
            
        if student["password"] and student["password"] != password:
            return jsonify({"error": "Invalid password."}), 401
            
        return jsonify({
            "role": "student",
            "name": student["name"],
            "studentId": student["student_id"],
            "class": student["class"]
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/supervisor/login', methods=['POST'])
def supervisor_login():
    data = request.json or {}
    supervisor_id = data.get('supervisor_id')
    password = data.get('password')
    
    if not supervisor_id or not password:
        return jsonify({"error": "Missing supervisor_id or password"}), 400
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT id, name FROM supervisors WHERE id = %s", (supervisor_id,))
        supervisor = cursor.fetchone()
        
        cursor.close()
        conn.close()
        
        if not supervisor:
            return jsonify({"error": "Supervisor ID not registered."}), 404
            
        if str(supervisor["id"]) != str(password):
            return jsonify({"error": "Invalid password."}), 401
            
        return jsonify({
            "role": "supervisor",
            "name": supervisor["name"],
            "supervisorId": supervisor["id"]
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/student/match/reject', methods=['POST'])
def student_match_reject():
    data = request.json or {}
    project_id = data.get('project_id')
    supervisor_id = data.get('supervisor_id')
    remarks = data.get('remarks', '')
    
    if not project_id or not supervisor_id:
        return jsonify({"error": "Missing project_id or supervisor_id"}), 400
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Check current status
        cursor.execute("""
            SELECT status, student_confirmed FROM matches 
            WHERE project_id = %s AND supervisor_id = %s
        """, (project_id, supervisor_id))
        match = cursor.fetchone()
        
        if not match:
            cursor.close()
            conn.close()
            return jsonify({"error": "Match not found"}), 404
            
        old_status = match['status']
        old_confirmed = match['student_confirmed']
        
        remarks_db = f"Student: {remarks}" if remarks else "Student: Rejected"
        cursor.execute("""
            UPDATE matches 
            SET status = 'rejected', remarks = %s 
            WHERE project_id = %s AND supervisor_id = %s
        """, (remarks_db, project_id, supervisor_id))
        

            
        conn.commit()
        cursor.close()
        conn.close()
        return jsonify({"message": "Proposal successfully rejected by student"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/student/match/accept', methods=['POST'])
def student_match_accept():
    data = request.json or {}
    project_id = data.get('project_id')
    supervisor_id = data.get('supervisor_id')
    
    if not project_id or not supervisor_id:
        return jsonify({"error": "Missing project_id or supervisor_id"}), 400
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT id, status FROM matches 
            WHERE project_id = %s AND supervisor_id = %s
        """, (project_id, supervisor_id))
        match = cursor.fetchone()
        
        if not match:
            cursor.close()
            conn.close()
            return jsonify({"error": "Match not found."}), 404
            
        if match['status'] != 'accepted':
            cursor.close()
            conn.close()
            return jsonify({"error": "Cannot accept. Supervisor must accept proposal first."}), 400
            
        # Verify supervisor capacity
        cursor.execute("""
            SELECT s.capacity, COALESCE(m.load_count, 0) as current_load
            FROM supervisors s
            LEFT JOIN (
                SELECT supervisor_id, COUNT(*) as load_count 
                FROM matches 
                WHERE status = 'accepted' AND student_confirmed = 1
                GROUP BY supervisor_id
            ) m ON s.id = m.supervisor_id
            WHERE s.id = %s
        """, (supervisor_id,))
        sv = cursor.fetchone()
        if sv and sv["current_load"] >= sv["capacity"]:
            cursor.close()
            conn.close()
            return jsonify({"error": "Supervisor has reached maximum guidance capacity."}), 400

        cursor.execute("""
            UPDATE matches 
            SET student_confirmed = 1 
            WHERE project_id = %s AND supervisor_id = %s
        """, (project_id, supervisor_id))
        
        # Reject those other accepted matches for this project
        cursor.execute("""
            UPDATE matches 
            SET status = 'rejected', remarks = 'Student accepted another supervisor allocation'
            WHERE project_id = %s AND supervisor_id != %s AND status = 'accepted'
        """, (project_id, supervisor_id))
        
        # Automatically reject other pending/recommended proposals for this project
        cursor.execute("""
            UPDATE matches 
            SET status = 'rejected', remarks = 'Student accepted another supervisor allocation'
            WHERE project_id = %s AND supervisor_id != %s AND status = 'recommended'
        """, (project_id, supervisor_id))
        
        # Sync physical current_load column in supervisors table
        sync_supervisor_loads(cursor)
        conn.commit()
        cursor.close()
        conn.close()
        return jsonify({"message": "Proposal allocation finalized and accepted by student."})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/student/status', methods=['GET'])
def student_status():
    student_name = request.args.get('student_name')
    if not student_name:
        return jsonify({"error": "Missing student_name"}), 400
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Find all proposed projects for the student
        cursor.execute("""
            SELECT id, title, project_area FROM project 
            WHERE student_name = %s AND status = 'proposed'
            ORDER BY id DESC
        """, (student_name,))
        projects = cursor.fetchall()
        
        results = []
        for proj in projects:
            # Find all matches in matches table for this project
            cursor.execute("""
                SELECT m.id as match_id, m.status as match_status, m.proposal_text, m.remarks, m.student_confirmed,
                       m.similarity_score, m.originality_score, m.frequency_score,
                       s.id as supervisor_id, s.name as supervisor_name 
                FROM matches m
                JOIN supervisors s ON m.supervisor_id = s.id
                WHERE m.project_id = %s
                ORDER BY m.id DESC
            """, (proj['id'],))
            matches = cursor.fetchall()
            
            if not matches:
                # Draft
                results.append({
                    "project_id": proj['id'],
                    "student_name": student_name,
                    "title": proj['title'],
                    "project_area": proj['project_area'],
                    "match_id": None,
                    "status": "draft",
                    "supervisor_id": None,
                    "supervisor_name": None,
                    "proposal_text": None,
                    "remarks": None,
                    "student_confirmed": 0,
                    "similarity_score": None,
                    "originality_score": None,
                    "frequency_score": None
                })
            else:
                for match in matches:
                    api_status = 'pending' if match['match_status'] == 'recommended' else match['match_status']
                    results.append({
                        "project_id": proj['id'],
                        "student_name": student_name,
                        "title": proj['title'],
                        "project_area": proj['project_area'],
                        "match_id": match['match_id'],
                        "status": api_status,
                        "supervisor_id": match['supervisor_id'],
                        "supervisor_name": match['supervisor_name'],
                        "proposal_text": match['proposal_text'],
                        "remarks": match['remarks'],
                        "student_confirmed": match['student_confirmed'],
                        "similarity_score": match['similarity_score'],
                        "originality_score": match['originality_score'],
                        "frequency_score": match['frequency_score']
                    })
                    
        cursor.close()
        conn.close()
        return jsonify(results)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/supervisor/<int:svId>/requests', methods=['GET'])
def supervisor_requests(svId):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT m.id, m.project_id, m.similarity_score, m.originality_score, m.frequency_score, m.proposal_text, 
                   p.title, p.student_name, p.project_area, s.class AS student_class, s.student_id
            FROM matches m
            JOIN project p ON m.project_id = p.id
            LEFT JOIN students s ON p.student_name = s.name
            WHERE m.supervisor_id = %s AND m.status = 'recommended'
        """, (svId,))
        res = cursor.fetchall()
        
        # Map response format
        formatted = []
        for row in res:
            formatted.append({
                "id": row["id"],
                "project_id": row["project_id"],
                "title": row["title"],
                "student_name": row["student_name"],
                "student_id": row["student_id"] if row["student_id"] else "N/A",
                "student_class": row["student_class"] if row["student_class"] else "N/A",
                "project_area": row["project_area"],
                "similarity_score": row["similarity_score"] / 100.0,
                "originality_score": row["originality_score"] / 100.0 if row["originality_score"] is not None else None,
                "frequency_score": row["frequency_score"] / 100.0 if row["frequency_score"] is not None else None,
                "proposal_text": row["proposal_text"]
            })
            
        cursor.close()
        conn.close()
        return jsonify(formatted)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/supervisor/<int:svId>/assigned', methods=['GET'])
def supervisor_assigned(svId):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT m.id, p.student_name, p.title, p.project_area, m.created_at,
                   m.proposal_text, s.class as student_class, s.student_id, m.student_confirmed,
                   m.project_id
            FROM matches m
            JOIN project p ON m.project_id = p.id
            LEFT JOIN students s ON p.student_name = s.name
            WHERE m.supervisor_id = %s AND m.status = 'accepted' AND m.student_confirmed = 1
        """, (svId,))
        res = cursor.fetchall()
        
        # Format created_at to ISO string
        for row in res:
            if row["created_at"]:
                row["created_at"] = row["created_at"].isoformat()
                
        cursor.close()
        conn.close()
        return jsonify(res)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/supervisors/<int:svId>/capacity', methods=['PUT'])
def update_capacity(svId):
    data = request.json or {}
    capacity = data.get('capacity')
    if capacity is None:
        return jsonify({"error": "Missing capacity"}), 400
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("UPDATE supervisors SET capacity = %s WHERE id = %s", (capacity, svId))
        conn.commit()
        
        cursor.close()
        conn.close()
        return jsonify({"message": "Capacity updated successfully"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/match/respond', methods=['POST'])
def match_respond():
    data = request.json or {}
    project_id = data.get('project_id')
    supervisor_id = data.get('supervisor_id')
    action = data.get('action') # 'accept' or 'reject'
    remarks = data.get('remarks', '')
    
    if not project_id or not supervisor_id or not action:
        return jsonify({"error": "Missing project_id, supervisor_id or action"}), 400
        
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        status_val = "accepted" if action == "accept" else "rejected"
        
        # If accepting, check current load vs capacity first
        if action == "accept":
            cursor.execute("""
                SELECT s.capacity, COALESCE(m.load_count, 0) as current_load
                FROM supervisors s
                LEFT JOIN (
                    SELECT supervisor_id, COUNT(*) as load_count 
                    FROM matches 
                    WHERE status = 'accepted' AND student_confirmed = 1
                    GROUP BY supervisor_id
                ) m ON s.id = m.supervisor_id
                WHERE s.id = %s
            """, (supervisor_id,))
            sv = cursor.fetchone()
            if sv and sv["current_load"] >= sv["capacity"]:
                cursor.close()
                conn.close()
                return jsonify({"error": "Supervisor has reached maximum guidance capacity."}), 400
                
        remarks_db = (f"Supervisor: {remarks}" if remarks else "Supervisor: Rejected") if action == "reject" else remarks
        # Update matches table status and remarks
        cursor.execute("""
            UPDATE matches 
            SET status = %s, remarks = %s 
            WHERE project_id = %s AND supervisor_id = %s
        """, (status_val, remarks_db, project_id, supervisor_id))
        
        # If accepted, set other match proposals of the project to rejected
        if action == "accept":
            # Set other pending match requests for the same project to rejected
            cursor.execute("""
                UPDATE matches 
                SET status = 'rejected', remarks = 'Supervisor accepted another student allocation'
                WHERE project_id = %s AND supervisor_id != %s AND status = 'recommended'
            """, (project_id, supervisor_id))
            
        conn.commit()
        cursor.close()
        conn.close()
        return jsonify({"message": f"Proposal successfully {status_val}"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/supervisor/<int:svId>/history', methods=['GET'])
def supervisor_history(svId):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT m.id, m.project_id, m.similarity_score, m.originality_score, m.frequency_score, 
                   m.proposal_text, m.status as match_status, m.remarks, m.created_at, m.student_confirmed,
                   p.title, p.student_name, p.project_area, s.class AS student_class, s.student_id
            FROM matches m
            JOIN project p ON m.project_id = p.id
            LEFT JOIN students s ON p.student_name = s.name
            WHERE m.supervisor_id = %s AND m.status IN ('accepted', 'rejected')
            ORDER BY m.id DESC
        """, (svId,))
        res = cursor.fetchall()
        
        # Map response format
        formatted = []
        for row in res:
            formatted.append({
                "id": row["id"],
                "project_id": row["project_id"],
                "title": row["title"],
                "student_name": row["student_name"],
                "student_class": row["student_class"] if row["student_class"] else "N/A",
                "student_id": row["student_id"] if row["student_id"] else "N/A",
                "project_area": row["project_area"],
                "similarity_score": row["similarity_score"] / 100.0 if row["similarity_score"] is not None else None,
                "originality_score": row["originality_score"] / 100.0 if row["originality_score"] is not None else None,
                "frequency_score": row["frequency_score"] / 100.0 if row["frequency_score"] is not None else None,
                "proposal_text": row["proposal_text"],
                "status": row["match_status"],
                "remarks": row["remarks"] if row["remarks"] else "",
                "created_at": row["created_at"].isoformat() if row["created_at"] else None,
                "student_confirmed": row["student_confirmed"]
            })
            
        cursor.close()
        conn.close()
        return jsonify(formatted)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    # Run on default port 5000
    app.run(host='127.0.0.1', port=5000, debug=True)
