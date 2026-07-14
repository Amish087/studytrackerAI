# StudyTracker AI

StudyTracker AI is a React, Express, and MongoDB application that records study sessions and turns that history into charts, AI-generated quizzes, explanations, and personalised study recommendations.

## Features

- Record subject, topic, hours, date, optional confidence, optional marks, and notes.
- Display subject totals and daily progress charts.
- Generate multiple-choice quizzes from the last 7, 30, or 90 days of study history.
- Save quiz attempts and calculate scores.
- Ask an AI study coach questions with recent study history as context.
- Recommend subjects to prioritise using study time, marks, and confidence.

## Setup

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `MONGO_URI` and `OPENAI_API_KEY`. Never put the API key in frontend code.
   The backend requires Node.js 18 or newer because it uses the built-in `fetch` API.
3. Start the two apps in separate terminals:

```bash
cd backend
npm install
npm start
```

```bash
cd frontend
npm install
npm start
```

## Architecture

React calls `/api/ai/*`; Express fetches only the relevant MongoDB sessions, creates a compact subject/topic summary, and calls the OpenAI Responses API on the backend. Quiz results use JSON and are saved in MongoDB. Recommendation priorities are calculated locally first, so they remain data-based even without an API key.
