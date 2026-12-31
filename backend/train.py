# --- Step 0: Import Library ---
import pandas as pd
import torch
import numpy as np
import pickle
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import classification_report, confusion_matrix
import seaborn as sns
import matplotlib.pyplot as plt

from sqlalchemy import create_engine
from transformers import BertTokenizer, BertForSequenceClassification, Trainer, TrainingArguments

# --- Step 1: Connect ke Database & Load Dataset ---
engine = create_engine("mysql+mysqlconnector://root:@localhost/fyp_db")

df = pd.read_sql("SELECT title, project_area FROM project", con=engine)
print("Jumlah data:", len(df))
print(df.head())

# --- Step 2: Encode Label (project_area) ---
le = LabelEncoder()
df["label"] = le.fit_transform(df["project_area"])

# Simpan LabelEncoder untuk inference
pickle.dump(le, open("label_encoder.pkl", "wb"))

# --- Step 3: Train-Test Split ---
train_texts, val_texts, train_labels, val_labels = train_test_split(
    df["title"].tolist(), df["label"].tolist(), test_size=0.2, random_state=42
)

# --- Step 4: Tokenization ---
tokenizer = BertTokenizer.from_pretrained("bert-base-uncased")

train_encodings = tokenizer(train_texts, truncation=True, padding=True, max_length=128)
val_encodings = tokenizer(val_texts, truncation=True, padding=True, max_length=128)

class ProjectDataset(torch.utils.data.Dataset):
    def __init__(self, encodings, labels):
        self.encodings = encodings
        self.labels = labels
    def __getitem__(self, idx):
        item = {key: torch.tensor(val[idx]) for key, val in self.encodings.items()}
        item["labels"] = torch.tensor(self.labels[idx])
        return item
    def __len__(self):
        return len(self.labels)

train_dataset = ProjectDataset(train_encodings, train_labels)
val_dataset = ProjectDataset(val_encodings, val_labels)

# --- Step 5: Load BERT Model ---
model = BertForSequenceClassification.from_pretrained("bert-base-uncased", num_labels=len(le.classes_))

# --- Step 6: Training Arguments ---
training_args = TrainingArguments(
    output_dir="./results",
    num_train_epochs=5,
    per_device_train_batch_size=16,
    per_device_eval_batch_size=16,
    warmup_steps=50,
    weight_decay=0.01,
    do_eval=True,
    logging_dir="./logs",
    logging_steps=10,
    save_strategy="epoch"
)

# --- Step 7: Trainer ---
trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=train_dataset,
    eval_dataset=val_dataset,
)

# --- Step 8: Train Model ---
trainer.train()

# --- Step 9: Evaluate Model ---
eval_results = trainer.evaluate()
print("Eval Results:", eval_results)

# --- Step 10: Performance Metrics Report ---
predictions = trainer.predict(val_dataset)
y_pred = predictions.predictions.argmax(axis=1)
y_true = val_labels

unique_labels = np.unique(y_true + y_pred.tolist())

print("\n=== Classification Report ===")
print(classification_report(
    y_true,
    y_pred,
    labels=unique_labels,
    target_names=[le.classes_[i] for i in unique_labels]
))

# --- Step 11: Confusion Matrix ---
cm = confusion_matrix(y_true, y_pred, labels=unique_labels)
plt.figure(figsize=(10,8))
sns.heatmap(cm, annot=True, fmt="d", cmap="Blues",
            xticklabels=[le.classes_[i] for i in unique_labels],
            yticklabels=[le.classes_[i] for i in unique_labels])
plt.xlabel("Predicted")
plt.ylabel("True")
plt.title("Confusion Matrix - BERT Project Classifier")
plt.show()

# --- Step 12: Save Model & Tokenizer ---
model.save_pretrained("bert_project_classifier")
tokenizer.save_pretrained("bert_project_classifier")

print("✅ Model, tokenizer & LabelEncoder disimpan dalam folder bert_project_classifier + file label_encoder.pkl")
