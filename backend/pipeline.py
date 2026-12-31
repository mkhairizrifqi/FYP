import mysql.connector
import pickle
import numpy as np
import pandas as pd
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
from transformers import BertTokenizer, BertForSequenceClassification

# --- Step 0: Load embedding model ---
embed_model = SentenceTransformer("all-MiniLM-L6-v2")

# --- Step 1: Connect to database ---
conn = mysql.connector.connect(
    host="localhost", user="root", password="", database="fyp_db"
)
cursor = conn.cursor(dictionary=True)

# --- Step 2: Student enters title ---
student_title = input("Enter your FYP title: ")

cursor.execute("""
    INSERT INTO project (title, cleaned_title, status)
    VALUES (%s, %s, %s)
""", (student_title, student_title.lower().strip(), "proposed"))
conn.commit()

cursor.execute("SELECT LAST_INSERT_ID() as id")
project_id = cursor.fetchone()["id"]
print(f"\n✅ Project inserted with ID {project_id}")

# --- Step 2b: Load classifier model & label encoder ---
tokenizer = BertTokenizer.from_pretrained("./bert_project_classifier")
model_cls = BertForSequenceClassification.from_pretrained("./bert_project_classifier")

le = pickle.load(open("label_encoder.pkl", "rb"))   # simpan dari training
label_map = dict(enumerate(le.classes_))

# --- Step 3: Predict Project Area ---
inputs = tokenizer(student_title.lower().strip(), return_tensors="pt", padding="max_length", truncation=True)
outputs = model_cls(**inputs)
pred_label = outputs.logits.argmax(dim=1).item()
best_area = label_map[pred_label]

cursor.execute("UPDATE project SET project_area = %s WHERE id = %s", (best_area, project_id))
conn.commit()
print(f"✅ Project area predicted and updated to {best_area}")

# --- Step 3b: Generate embedding ---
proj_vector = embed_model.encode(student_title.lower().strip()).reshape(1, -1)
cursor.execute(
    "INSERT INTO embeddings (project_id, vector) VALUES (%s, %s)",
    (project_id, pickle.dumps(proj_vector))
)
conn.commit()
print("✅ Embedding generated and stored")

# --- Step 4: Supervisor Matching ---
cursor.execute("SELECT id, name, expertise, capacity, current_load FROM supervisors")
supervisors = cursor.fetchall()

scores = []

# --- Step 5: Originality & Frequency ---
cursor.execute("SELECT title FROM project WHERE status='previous'")
past_titles = cursor.fetchall()

similarities = []
freq_count = 0

for row in past_titles:
    past_title = row["title"].lower().strip()
    if student_title.lower().strip() == past_title:
        freq_count += 1
        similarities.append((past_title, 1.0))
        continue

    past_vector = embed_model.encode(past_title).reshape(1, -1)
    score = cosine_similarity(proj_vector, past_vector)[0][0]
    similarities.append((past_title, score))
    if score >= 0.8:
        freq_count += 1

avg_similarity = sum([sim for _, sim in similarities]) / len(similarities) if similarities else 0
originality_score = max(0, min(1 - avg_similarity, 1))
freq_score = min(freq_count / 3.0, 1.0)

similarities.sort(key=lambda x: x[1], reverse=True)
top10_titles = similarities[:10]

print("\n📊 Top 10 Similar Titles:")
for title, sim in top10_titles:
    print(f"- {title} (Similarity: {sim:.2f})")

# --- Supervisor Scoring ---
for sv in supervisors:
    cap_score = max(0, (sv["capacity"] - sv["current_load"]) / sv["capacity"])
    cap_score = max(0, min(cap_score, 1))

    expertise_list = [exp.strip().lower() for exp in sv["expertise"].split(",")]

    if best_area.strip().lower() in expertise_list:
        final_score = ((0.7 * originality_score) +
                       (0.1 * freq_score) +
                       (0.2 * cap_score)) * 100

        scores.append({
            "supervisor_id": sv["id"],
            "name": sv["name"],
            "final_score": final_score,
            "originality_score": originality_score * 100,
            "freq_score": freq_score * 100,
            "cap_score": cap_score * 100,
            "project_area": best_area
        })

scores.sort(key=lambda x: x["final_score"], reverse=True)
top3 = scores[:3]

# --- Step 6: Decision Logic ---
if not top3:
    print("\n❌ No supervisor found with matching expertise")
else:
    if top3[0]["final_score"] >= 80:
        print(f"\n✅ Strong match")
    elif top3[0]["final_score"] >= 50:
        print(f"\n⚠️ Moderate match")
    else:
        print(f"\n❌ Weak match")

    print(f"Final Score: {top3[0]['final_score']:.2f}%")
    print("Top 3 Supervisors:")
    for s in top3:
        print(f"- {s['name']} (Area: {s['project_area']})")

    def print_ascii_bar(label, score):
        bar = "█" * int(score/2)
        print(f"{label:<13} | {bar} {score:.2f}%")

    print("\nModule Scores (ASCII Graph)\n")
    print_ascii_bar("Originality", top3[0]["originality_score"])
    print_ascii_bar("Frequency", top3[0]["freq_score"])
    print_ascii_bar("Capacity", top3[0]["cap_score"])
