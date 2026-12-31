import pandas as pd
import re

# --- Step 1: Load Dataset Lama + Baru ---
df_old = pd.read_csv("C:/Users/User/OneDrive/fyp_system/backend/DATASET.csv", skiprows=4)
df_new = pd.read_csv("C:/Users/User/OneDrive/fyp_system/backend/dataset23.csv", encoding="latin1")



# Buang whitespace pada nama column
df_old.columns = df_old.columns.str.strip()
df_new.columns = df_new.columns.str.strip()

# Ambil hanya column yang diperlukan
df_old = df_old[["Project Area", "Project Title", "Supervisor"]]
df_new = df_new[["Project Area", "Project Title", "Supervisor"]]

# --- Step 2: Gabungkan Dataset ---
df = pd.concat([df_old, df_new], ignore_index=True)

# --- Step 3: Clean Project Titles ---
def clean_title(text):
    if pd.isna(text):
        return ""
    text = text.lower().strip()
    text = re.sub(r'[^\w\s]', '', text)  
    text = re.sub(r'\s+', ' ', text)     
    return text

df["project_title"] = df["Project Title"].apply(clean_title)

# --- Step 4: Clean Supervisor Names ---
def clean_supervisor(name):
    if pd.isna(name):
        return ""
    name = name.strip()
    name = re.sub(r'\s+', ' ', name)
    return name.title()

df["supervisor"] = df["Supervisor"].apply(clean_supervisor)

# --- Step 5: Normalize Project Area ---
df["project_area"] = df["Project Area"].str.strip().str.lower()

# --- Step 6: Remove Duplicate Titles ---
df = df.drop_duplicates(subset=["project_title"])

# --- Step 7: Keep only cleaned columns ---
df_cleaned = df[["project_area", "project_title", "supervisor"]]

# --- Step 8: Save Cleaned Dataset Gabungan ---
df_cleaned.to_csv("C:/Users/User/OneDrive/fyp_system/backend/REAL_DATA.csv", index=False)

print("✅ Dataset gabungan siap! Rekod:", len(df_cleaned))
