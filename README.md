# EcoEcho AI: Forest Command Center

## Project Summary

EcoEcho AI is a futuristic digital twin interface designed for real-time rainforest monitoring. Operating as a "Forest Command Center," this application leverages advanced AI to detect environmental threats, track biodiversity, and engage citizen rangers in conservation efforts. Inspired by a 2026 aesthetic, EcoEcho provides a glassmorphic 3D forest map, bioluminescent audio visualizations, and an autonomous Gemini Ranger log, offering a cutting-edge platform for ecological surveillance and rapid response.

## Tech Stack

*   **Frontend:** React.js
*   **AI Model:** Google Gemini 2.5 Flash
*   **Backend & Database:** Firebase (Authentication & Firestore)
*   **Styling:** Tailwind CSS
*   **Animations:** Framer Motion
*   **Video Playback:** React-Player

## Key Features

*   **Real-time Acoustic Detection:** Utilizes the Gemini 2.5 Flash model to analyze live audio feeds from various global rainforests, identifying critical sound categories such as chainsaws, power tools, engines (indicating illegal logging), and rare birdsong.
*   **Dynamic Global Health Index:** Provides a real-time "Global Health Index" calculated from the most recent incident data, visually indicating the overall health status of monitored ecosystems.
*   **Eco-Credits System:** Rewards authenticated Citizen Rangers with "Eco-Credits" for validating rare bird calls and confirming incident reports, incentivizing active participation in conservation.
*   **Interactive 3D Forest Map:** A visually immersive glassmorphic 3D map allows rangers to "teleport" between different biomes (Amazon, Congo, Taiga, Logging Site) and observe real-time data overlays.
*   **Autonomous Ranger Log:** A continuous log displays AI-generated observations, threat levels, intervention strategies, and biodiversity impacts, keeping rangers informed of unfolding events.
*   **AI Ranger Chatbot:** An integrated Gemini-powered chatbot provides instant answers to Ranger queries about current environmental status, recent incidents, and system operations.
*   **Threat Simulation & Manual Override:** Includes a "Demo Mode" for simulated threats and a "Trigger Threat" button for manual critical incident activation, allowing for testing and training.

## Setup Instructions

To run EcoEcho AI locally, you'll need to set up a Firebase project and configure its credentials.

### 1. Create a Firebase Project

1.  Go to the [Firebase Console](https://console.firebase.google.com/).
2.  Click "Add project" and follow the on-screen instructions.
3.  Once your project is created, click the "Web" icon (`</>`) to add a web app to your Firebase project.
4.  Register your app and copy the Firebase configuration object. It will look something like this:

    ```javascript
    const firebaseConfig = {
      apiKey: "YOUR_API_KEY",
      authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
      projectId: "YOUR_PROJECT_ID",
      storageBucket: "YOUR_PROJECT_ID.appspot.com",
      messagingSenderId: "YOUR_SENDER_ID",
      appId: "YOUR_APP_ID"
    };
    ```

### 2. Enable Firebase Services

In your Firebase project console:

*   **Authentication:**
    1.  Navigate to "Build" > "Authentication".
    2.  Go to the "Sign-in method" tab.
    3.  Enable "Email/Password" as a provider.
*   **Firestore Database:**
    1.  Navigate to "Build" > "Firestore Database".
    2.  Click "Create database".
    3.  Start in "production mode" (you can adjust security rules later if needed, but for local testing, this is usually sufficient).
    4.  Choose a Cloud Firestore location (e.g., `nam5 (United States)`).

### 3. Configure API Keys

The application uses `process.env.API_KEY` for the Google Gemini API key. For local development, you'll need to provide this.

1.  Create a `.env` file in the root directory of the project.
2.  Add your Google Gemini API key to this file:

    ```
    API_KEY=YOUR_GEMINI_API_KEY
    ```
    (Replace `YOUR_GEMINI_API_KEY` with your actual key obtained from [Google AI Studio](https://aistudio.google.com/)).

### 4. Update Firebase Configuration in `firebaseConfig.ts`

Open `firebaseConfig.ts` and replace the placeholder `config` object with your actual Firebase configuration you copied in step 1.

```typescript
// firebaseConfig.ts
// ... (other imports)

const config = { 
   apiKey: 'YOUR_API_KEY',
   authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
   projectId: 'YOUR_PROJECT_ID',
   storageBucket: 'YOUR_PROJECT_ID.firebasestorage.app',
   messagingSenderId: 'YOUR_SENDER_ID',
   appId: 'YOUR_APP_ID'
};

// ... (rest of the file)
```

### 5. Install Dependencies and Run

1.  Clone the repository:
    ```bash
    git clone [repository-url]
    cd EcoEcho-AI
    ```
2.  Install the necessary dependencies. This project uses ES modules, so ensure your environment supports them.
    ```bash
    npm install
    # or
    yarn install
    ```
3.  Start the development server:
    ```bash
    npm start
    # or
    yarn start
    ```

The application should now be running, and you can access it in your browser, typically at `http://localhost:5173` (or whatever port your development server uses). You'll be presented with the Ranger Portal login page.
