# HealthLens AI - Intelligent Symptom Analysis Assistant

HealthLens AI is a modern, responsive web application that leverages Google's Gemini AI to provide instant, informational guidance based on symptom descriptions and images. It features voice-to-text input, secure image analysis, and a curated set of health tips.

## 🚀 Features

- **AI-Powered Analysis**: Uses Gemini 3 Flash for fast and accurate symptom interpretation.
- **Multimodal Input**: Supports both text descriptions and image uploads (e.g., skin rashes, visible symptoms).
- **Voice-to-Text**: Integrated speech recognition for hands-free symptom description.
- **Responsive Design**: Built with React and Tailwind CSS for a seamless experience on mobile and desktop.
- **Privacy Focused**: Clear disclaimers and secure processing of health information.
- **Health Tips**: Daily rotating wellness advice to encourage healthy habits.

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS
- **AI**: @google/genai (Gemini API)
- **Icons**: Lucide React
- **Animations**: Framer Motion

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18 or higher)
- [npm](https://www.npmjs.com/)

## ⚙️ Setup Instructions

1. **Clone the repository**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/healthlens-ai.git
   cd healthlens-ai
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file in the root directory and add your Gemini API Key:
   ```env
   GEMINI_API_KEY=your_api_key_here
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```

## ⚠️ Disclaimer

This application is for **informational purposes only**. It is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition.

## 📄 License

This project is licensed under the MIT License.
