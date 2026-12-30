# CRISISCONNECT

## Overview

CRISISCONNECT is an earthquake severity prediction system that leverages machine learning to analyze seismic data and predict the severity of earthquakes. The system uses historical earthquake data from 1995-2023 to train a predictive model, providing real-time severity assessments and resource allocation recommendations.

## Features

- **Earthquake Severity Prediction**: Predicts earthquake severity (Low, Medium, High) based on input parameters such as magnitude, depth, latitude, and longitude.
- **Real-time Dashboard**: Interactive dashboard displaying prediction results, metrics, and historical data.
- **Resource Allocation**: Automated suggestions for government, NGO, and individual responses based on predicted severity.
- **User Management**: Secure user authentication and prediction history tracking.
- **Performance Monitoring**: Comprehensive metrics and confusion matrices for model evaluation.

## Technology Stack

### Frontend
- **Framework**: Next.js with TypeScript
- **Styling**: Tailwind CSS (via PostCSS)
- **State Management**: Zustand (predictionStore.ts)
- **Components**: Reusable UI components for forms, charts, and dashboards
- **API Integration**: Axios for backend communication

### Backend
- **Framework**: Flask (Python)
- **Machine Learning**: Scikit-learn (joblib for model serialization)
- **Database**: MongoDB (via PyMongo)
- **Authentication**: Flask-Bcrypt for password hashing
- **CORS**: Enabled for cross-origin requests

### Database
- **MongoDB**: Stores user data and prediction history
- **Collections**: 
  - `users`: User authentication data
  - `predictions`: Historical prediction records

## Performance Metrics

The predictive model has been evaluated on training and testing datasets with the following metrics:

### Training Metrics
- **Accuracy**: 94.79%
- **Precision**: 94.55%
- **Recall**: 94.79%
- **F1-Score**: 94.28%

### Testing Metrics
- **Accuracy**: 94.58%
- **Precision**: 94.22%
- **Recall**: 94.58%
- **F1-Score**: 94.01%

## Training and Testing Confusion Matrices

### Training Confusion Matrix
```
Predicted → Low    Medium    High
Actual ↓
Low          766     581       0
Medium       108    12667      1
High           0      52       69
```

### Testing Confusion Matrix
```
Predicted → Low    Medium    High
Actual ↓
Low          170     151       0
Medium        31     3182      1
High           0      10       16
```

## Installation and Setup

### Prerequisites
- Node.js (for frontend)
- Python 3.x (for backend)
- MongoDB (local or cloud instance)

### Backend Setup
1. Navigate to the `Backend` directory:
   ```bash
   cd Backend
   ```
2. Install Python dependencies:
   ```bash
   pip install -r ../Requirements.txt
   ```
3. Ensure MongoDB is running and update `config/db.py` with your connection details.
4. Run the Flask server:
   ```bash
   python app.py
   ```

### Frontend Setup
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. **Prediction Input**: Enter earthquake parameters (magnitude, depth, location) in the input form.
2. **View Results**: See the predicted severity and recommended resources.
3. **Dashboard**: Monitor metrics and view historical predictions.
4. **Admin Panel**: Access administrative features for data management.

## Dataset

The model is trained on historical earthquake data from 1995-2023, sourced from reliable seismic databases. The dataset includes parameters such as:
- Magnitude
- Depth
- Latitude/Longitude
- Date/Time
- Other seismic indicators

## Contributing

Contributions are welcome! Please fork the repository and submit a pull request.

## License

This project is licensed under the MIT License.
