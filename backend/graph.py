import pandas as pd
import matplotlib.pyplot as plt

# Load CSV
df = pd.read_csv("C:/Users/User/OneDrive/fyp_system/FYPulse Usability Evaluation Form (Responses) - Form Responses.csv")

sus_questions = [
    "1. I think that I would like to use this system frequently.",
    "2.  I found the system unnecessarily complex.",
    "3.  I thought the system was easy to use.",
    "4.  I think that I would need the support of a technical person to be able to use this system.",
    "5.  I found the various functions in this system were well integrated.",
    "6.  I thought there was too much inconsistency in this system.",
    "7.  I would imagine that most people would learn to use this system very quickly.",
    "8.  I found the system very cumbersome to use.",
    "9.  I felt very confident using the system.",
    "10.  I needed to learn a lot of things before I could get going with this system."
]

labels = [
    "Q1 Frequent Use","Q2 Complexity","Q3 Easy to Use","Q4 Need Support",
    "Q5 Integration","Q6 Inconsistency","Q7 Quick Learn","Q8 Cumbersome",
    "Q9 Confidence","Q10 Learning Effort"
]

# Kira purata skor
mean_scores = df[sus_questions].mean()

# Plot graf bar
plt.figure(figsize=(12,6))
bars = plt.bar(range(1,11), mean_scores, 
               color=['green' if s>=4 else 'orange' if s>=3 else 'red' for s in mean_scores], 
               edgecolor='black')

# Tambah nilai purata di atas bar
for i, bar in enumerate(bars):
    yval = bar.get_height()
    plt.text(bar.get_x() + bar.get_width()/2, yval + 0.05, f"{round(yval,2)}",
             ha='center', va='bottom', fontsize=9)

# Garis purata keseluruhan
plt.axhline(mean_scores.mean(), color='blue', linestyle='--', label=f'Overall Avg: {mean_scores.mean():.2f}')

# Label axis
plt.title("System Usability Scale (SUS) - Average Scores per Question")
plt.ylabel("Average Likert Score (1–5)")
plt.xticks(range(1,11), labels, rotation=30, ha="right")
plt.ylim(0,5)
plt.legend()
plt.tight_layout()
plt.show()
