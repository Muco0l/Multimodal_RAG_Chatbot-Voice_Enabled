# 🧠 Multi-Modal RAG Chatbot (Voice-Enabled)

A full-stack **Multi-Modal Retrieval-Augmented Generation (RAG) Assistant** that allows users to query **private documents and the live web** using text and voice.
The system understands **text, tables, and images from PDFs**, supports **hybrid retrieval**, and returns **source-cited answers** through a modern web interface.

---

## ✨ Key Features

* 📄 **Multi-Modal Document Ingestion**
  Extracts and understands **text, tables, and images** from PDFs.

* 🔀 **Dual Query Modes**

  * **Document-Only Mode** (privacy-focused)
  * **Hybrid Mode** (documents + live web)

* 🎙️ **Voice-Enabled Queries**
  Hands-free interaction using speech-to-text.

* 🔍 **Source-Cited Responses**
  Every answer includes document references and/or URLs.

* ⚡ **Asynchronous & High-Performance Backend**
  Built with FastAPI and async pipelines for low latency.

---

## 🏗️ Tech Stack

### Frontend

* **Next.js (React)**
* **Tailwind CSS**
* TypeScript

### Backend

* **FastAPI**
* Uvicorn
* Asyncio

### AI & Retrieval

* LangChain
* OpenAI LLMs & Embeddings
* Vector Database (Pinecone)
* Web Search (Serper API)

### Voice & Parsing

* Speech-to-Text (Deepgram)
* PDF Parsing: unstructured.io, PyMuPDF

---

## 📁 Project Structure

```text
multimodal_rag/
├── backend/
│   ├── main.py              # FastAPI backend entry point
│   └── requirements.txt     # Python dependencies
│
├── frontend/
│   ├── app/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── package.json
│   ├── package-lock.json
│   ├── next.config.mjs
│   ├── tailwind.config.ts
│   ├── postcss.config.mjs
│   ├── tsconfig.json
│   └── next-env.d.ts
│
├── .gitignore
└── README.md
```

---

## 🔄 Data Flow Overview

1. **Document Upload**

   * PDFs are parsed asynchronously
   * Text, tables, and images are extracted
   * Embeddings are stored in the vector database

2. **Query Processing**

   * User query triggers document retrieval
   * Optional parallel web search (hybrid mode)
   * LLM synthesizes an answer with citations

3. **Response Delivery**

   * Markdown-formatted answer
   * Source references included
   * Optional voice input supported

---

## 🚀 Getting Started

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/Muco0l/Multimodal_RAG_Chatbot-Voice_Enabled.git
cd multimodal_rag
```

---

### 2️⃣ Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
```

Create a `.env` file:

```env
OPENAI_API_KEY=your_key
PINECONE_API_KEY=your_key
SERPER_API_KEY=your_key
DEEPGRAM_API_KEY=your_key
```

Run backend:

```bash
uvicorn main:app --reload
```

---

### 3️⃣ Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

---

## 🎥 Demo

A full demo showcasing:

* Document upload
* Mode switching
* Multi-modal querying
* Web retrieval
* Voice input

▶️ Demo Video: [https://www.youtube.com/watch?v=8BERgqxxa2I](https://www.youtube.com/watch?v=8BERgqxxa2I)

---

## 📌 Key Learnings

* Designed **agentic RAG pipelines**
* Implemented **parallel retrieval & ingestion**
* Optimized PDF chunking and embeddings
* Integrated multiple external AI services
* Built a production-ready full-stack AI system

---

## 🧠 Future Enhancements

* Multi-document chat memory
* Vision-language reasoning on images
* User authentication & session persistence
* Streaming responses
* Mobile-friendly UI

---

## 👤 Author

**Mukul S.**
Final Year IT Student | AI / ML | Full-Stack Development
📅 Project Date: October 2025

---

## ⭐ If you like this project

Give it a ⭐ on GitHub — it really helps!
