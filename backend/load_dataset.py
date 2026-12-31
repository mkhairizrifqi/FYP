import pandas as pd
from sqlalchemy import create_engine

# --- Step 1: Connect ke Database ---
engine = create_engine("mysql+mysqlconnector://fyp_userr:fyp_pass@localhost/fyp_db")

# --- Step 2: Load Dataset Gabungan ---
df = pd.read_csv("C:/Users/User/OneDrive/fyp_system/backend/REAL_DATA.csv")

# --- Step 3: Prepare DataFrame ikut schema 'project'
projects_df = pd.DataFrame({
    "title": df["project_title"],
    "cleaned_title": df["project_title"].str.lower().str.strip(),
    "project_area": df["project_area"],
    "status": "previous"   # atau "proposed" untuk projek baru pelajar
})

# --- Step 4: Insert ke table 'project'
projects_df.to_sql("project", con=engine, if_exists="append", index=False)

print("✅ Dataset gabungan berjaya dimasukkan ke dalam table 'project'")
