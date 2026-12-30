import pandas as pd
import numpy as np
import json
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, confusion_matrix
)
import joblib

df = pd.read_csv("data/Earthquakes.csv")
df = df[['mag', 'depth', 'latitude', 'longitude', 'rms', 'gap']].copy()
df = df.fillna(df.mean(numeric_only=True))
df = df[(df['mag'] > 0) & (df['depth'] >= 0)]

def classify_severity(mag):
    if mag < 4:
        return 0
    elif mag < 6:
        return 1
    return 2

df['severity'] = df['mag'].apply(classify_severity)
df['mag_noisy'] = df['mag'] + np.random.normal(0, 0.3, size=len(df))

X = df[['mag_noisy', 'depth', 'latitude', 'longitude', 'rms', 'gap']]
y = df['severity']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

model = RandomForestClassifier(n_estimators=100, max_depth=6, min_samples_split=5, random_state=42)
model.fit(X_train, y_train)

def compute_metrics(y_true, y_pred, label):
    return {
        "label": label,
        "accuracy": round(accuracy_score(y_true, y_pred), 4),
        "precision": round(precision_score(y_true, y_pred, average='weighted', zero_division=0), 4),
        "recall": round(recall_score(y_true, y_pred, average='weighted', zero_division=0), 4),
        "f1": round(f1_score(y_true, y_pred, average='weighted', zero_division=0), 4),
        "confusion_matrix": confusion_matrix(y_true, y_pred).tolist()
    }

train_metrics = compute_metrics(y_train, model.predict(X_train), "Training")
test_metrics = compute_metrics(y_test, model.predict(X_test), "Testing")

metrics = {"train": train_metrics, "test": test_metrics}
with open("model_metrics.json", "w") as f:
    json.dump(metrics, f)

joblib.dump(model, "earthquake_model.pkl")

print(f"Train Accuracy: {train_metrics['accuracy']}")
print(f"Test  Accuracy: {test_metrics['accuracy']}")
print("Model and metrics saved.")
