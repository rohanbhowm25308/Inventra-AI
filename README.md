
<div align="center">

# ◈ INVENTRA AI

### Next-Generation AI-Powered Inventory Intelligence Platform

**Transforming Inventory Data into Intelligent Business Decisions**

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white)
![AI](https://img.shields.io/badge/Artificial_Intelligence-0078D4?style=for-the-badge)
![Analytics](https://img.shields.io/badge/Predictive_Analytics-FF6F00?style=for-the-badge)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Render](https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)

![Products](https://img.shields.io/badge/Inventory-1M%2B_Products-blue?style=flat-square)
![Access](https://img.shields.io/badge/Access-Public-success?style=flat-square)
![Version](https://img.shields.io/badge/Version-1.0-blueviolet?style=flat-square)

### 🌐 Explore Inventra AI

[![Live Demo](https://img.shields.io/badge/LAUNCH-LIVE_DEMO-0078FF?style=for-the-badge&logo=googlechrome&logoColor=white)](https://inventra-ai-yfad.onrender.com)
[![GitHub](https://img.shields.io/badge/VIEW-SOURCE_CODE-181717?style=for-the-badge&logo=github)](https://github.com/rohanbhowm25308/Inventra-AI)

**Think Smarter. Manage Better. Predict Ahead.**

</div>

---

##  About Inventra AI

**Inventra AI** is an AI-powered inventory intelligence and business analytics platform designed to transform traditional inventory management into a smarter, data-driven experience.

The platform combines Generative AI, statistical forecasting, predictive analytics, inventory management and database engineering to help businesses monitor stock, anticipate demand, identify unusual sales patterns and make informed operational decisions.

Built with Python and Flask, Inventra AI integrates a modern animated interface with a database containing over one million product records.

> Make every stock decision count.

---

##  Project Vision

Inventra AI aims to bridge the gap between traditional inventory management systems and modern AI-powered business intelligence.

Its core objectives are:

- Transform inventory data into actionable insights.
- Simplify large-scale inventory management.
- Identify potential stock shortages.
- Forecast future product demand.
- Enable intelligent business decision-making.
- Provide a centralized operational workspace.
- Reduce manual inventory analysis.

---

##  Key Features

### 01. Inventory Intelligence Dashboard

A centralized command center providing real-time views of stored inventory data.

- Active product monitoring.
- Total inventory valuation.
- Available stock units.
- Sales revenue analysis.
- Low-stock product monitoring.
- Top-selling product insights.

### 02. Large-Scale Product Management

Manage an inventory database containing more than one million product records.

- Product creation and modification.
- Product categorization.
- Product search and filtering.
- Stock threshold management.
- Product deactivation.
- Paginated inventory browsing.

### 03. Supplier Management System

Manage supplier information within a centralized workspace.

- Supplier registration.
- Supplier information management.
- Product and supplier association.
- Centralized supplier records.

### 04. Smart Stock Movement Engine

Track inventory movements and maintain operational visibility.

- Purchase transaction management.
- Sales transaction management.
- Stock adjustments through transactions.
- Transaction history.
- Inventory quantity updates.

### 05. Predictive Demand Forecasting

Anticipate upcoming inventory requirements using historical sales data.

- Seven-day demand predictions.
- Thirty-day historical sales analysis.
- Moving-average forecasting.
- Intelligent reorder quantity recommendations.
- Product-level demand insights.

The current forecasting engine uses a statistical moving-average baseline rather than a trained machine learning model.

### 06. Intelligent Stock Alerts

Identify products that require inventory attention.

- Low-stock detection.
- Product threshold monitoring.
- Replenishment recommendations.
- Statistical sales anomaly detection.
- Inventory risk visibility.

### 07. Sales Intelligence & Analytics

Convert sales transactions into meaningful business insights.

- Daily sales revenue analysis.
- Top-performing product identification.
- Sales performance monitoring.
- Historical sales insights.
- Data-driven business intelligence.

### 08. Generative AI Assistant

An integrated AI assistant powered by the Groq API.

- Natural language interaction.
- Inventory-related questions.
- Business insight assistance.
- AI-generated recommendations.
- Conversational decision support.

Requires a configured Groq API key.

### 09. CSV Import & Reporting Engine

Simplify inventory data ingestion and reporting.

- Bulk CSV product imports.
- Batch-based database operations.
- Inventory report generation.
- CSV report downloads.
- Transaction reporting.
- Streamed report exports.

### 10. Futuristic User Experience

A modern enterprise-inspired interface designed for intuitive interaction.

- Animated dark-blue background.
- Glowing visual elements.
- Interactive navigation sidebar.
- Responsive dashboard layouts.
- Dynamic data rendering.
- Professional developer footer.
- Social media integration.

---

##  Platform Highlights

| Capability | Details |
| :--- | :--- |
| Product Database | 1,000,004 product records in the supplied dataset |
| Core Workspace Modules | 8 |
| AI Integration | Groq API |
| Demand Forecast | 7-day prediction |
| Historical Forecast Window | 30 days |
| Data Pagination | 100 records per page |
| CSV Import | Batch processing |
| Database | SQLite |
| Backend | Python Flask |
| Deployment | Render Cloud |
| Website Access | Public demo |

---

##  Intelligence Engine

Inventra AI combines multiple analytical capabilities into a unified inventory workspace.

| Intelligence Layer | Function |
| :--- | :--- |
| Generative AI | Natural language assistance |
| Predictive Analytics | Future demand estimation |
| Statistical Intelligence | Sales anomaly detection |
| Business Intelligence | Inventory and revenue insights |
| Inventory Intelligence | Stock monitoring and replenishment |
| Data Engineering | CSV processing and database operations |

---

##  System Architecture

```mermaid
flowchart TD
    A[User] --> B[Inventra AI Interface]
    B --> C[Flask REST API]
    C --> D[Inventory Management Engine]
    C --> E[Predictive Analytics Engine]
    C --> F[Generative AI Assistant]
    C --> G[Import and Reporting Engine]
    D --> H[(SQLite Database)]
    E --> H
    G --> H
    F --> I[Groq API]
    H --> J[Business Intelligence Insights]
    J --> B
```

---

##  How Inventra AI Works

```mermaid
flowchart LR
    A[Inventory Data] --> B[Data Processing]
    B --> C[Inventory Database]
    C --> D[Statistical Analysis]
    D --> E[Demand Forecasting]
    E --> F[Stock Recommendations]
    F --> G[Business Decisions]
```

---

##  Forecasting Methodology

Inventra AI calculates future demand using historical sales observations.

### Average Daily Demand

```text
Average Daily Demand = Total Sales Units in Last 30 Days / 30
```

### Seven-Day Demand Forecast

```text
Predicted Demand = Average Daily Demand × 7
```

### Recommended Reorder Quantity

```text
Reorder Quantity = max(0, ceil(Predicted Demand + Stock Threshold - Current Stock))
```

The platform also applies statistical thresholds to identify unusually high daily sales activity.

---

##  Technology Stack

### Frontend

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

### Backend

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white)
![Gunicorn](https://img.shields.io/badge/Gunicorn-499848?style=for-the-badge&logo=gunicorn&logoColor=white)

### Artificial Intelligence & Analytics

- Groq API
- Generative AI
- Statistical Forecasting
- Predictive Analytics
- Anomaly Detection
- Business Intelligence

### Database & Deployment

![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)

---

##  Project Structure

```text
Inventra-AI/
│
├── app.py
├── inventory.db
├── requirements.txt
├── render.yaml
├── README.md
├── .env.example
├── .gitignore
│
├── templates/
│   └── index.html
│
└── static/
    ├── style.css
    ├── app.js
    └── sample.csv
```

---

##  API Architecture

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/` | Main application |
| GET | `/health` | Application health check |
| GET | `/api/data` | Dashboard and inventory data |
| POST | `/api/product` | Create or update products |
| POST | `/api/deactivate` | Deactivate products |
| POST | `/api/supplier` | Register suppliers |
| POST | `/api/movement` | Record stock transactions |
| POST | `/api/import` | Import CSV inventory data |
| GET | `/api/report/<kind>` | Export reports |
| POST | `/api/chat` | Generative AI assistant |

---

##  Installation & Local Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/rohanbhowm25308/Inventra-AI.git
cd Inventra-AI
```

### Step 2: Create a Virtual Environment

```bash
python -m venv .venv
```

Activate the environment on Windows:

```bash
.venv\Scripts\activate
```

For Linux or macOS:

```bash
source .venv/bin/activate
```

### Step 3: Install Dependencies

```bash
pip install -r requirements.txt
```

### Step 4: Configure Environment Variables

Create a `.env` file in the project root.

```env
GROQ_API_KEY=your_groq_api_key
```

Get your API key from:

https://console.groq.com/keys

Never upload your actual API key to GitHub.

### Step 5: Run the Application

```bash
python app.py
```

### Step 6: Open the Website

```text
http://127.0.0.1:5000
```

---

## ☁️ Render Cloud Deployment

Inventra AI includes a Render deployment configuration.

| Configuration | Value |
| :--- | :--- |
| Service Type | Web Service |
| Runtime | Python 3 |
| Branch | main |
| Build Command | pip install -r requirements.txt |
| Health Check | /health |

### Start Command

```bash
gunicorn --bind 0.0.0.0:$PORT --workers 1 --threads 4 --timeout 120 app:app
```

### Environment Variables

```env
PYTHON_VERSION=3.11.11
GROQ_API_KEY=your_groq_api_key
```

### Live Application

🔗 https://inventra-ai-yfad.onrender.com

No visitor password is required in the public demo configuration.

---

## ⚡ Performance Optimization

Inventra AI incorporates several optimizations for large inventory datasets.

- Server-side pagination.
- Batch-based CSV processing.
- On-demand dashboard data retrieval.
- Aggregated sales queries.
- Limited initial dashboard payloads.
- Streamed CSV report generation.
- Asynchronous frontend requests.
- Loading indicators and error handling.

These optimizations avoid loading the entire million-product catalog into the browser simultaneously.

---

## 🏢 Potential Industry Applications

Inventra AI demonstrates capabilities relevant to:

| Industry | Application |
| :--- | :--- |
| E-Commerce | Product and inventory monitoring |
| Retail | Stock replenishment planning |
| Warehousing | Inventory visibility |
| Supply Chain | Demand estimation |
| Manufacturing | Material inventory tracking |
| Wholesale | Bulk product management |
| Business Analytics | Operational decision support |

---

## 🔐 Security & Deployment Considerations

Inventra AI is currently designed as a public demonstration platform.

- API credentials are managed through environment variables.
- Sensitive configuration files are excluded from Git.
- Public visitors share the same inventory workspace.
- Visitors may modify demonstration inventory data.
- AI requests consume the configured API quota.
- Free Render storage is not persistent.

Production deployments should implement authentication, role-based access, rate limiting, audit logging and persistent database storage.

---

## 🎓 Project Background

Inventra AI was developed as part of a Python internship project with **LearnDepth**, demonstrating the practical integration of artificial intelligence, predictive analytics, database management and full-stack web development.

The project focuses on applying intelligent analytical techniques to real-world inventory and business management challenges.

---

## 👨‍💻 Developer

<div align="center">

### Rohan Bhowmik

**AI/ML | Generative AI | Data Science | Full Stack Development**

B.Tech Computer Science Engineering

Passionate about building intelligent, scalable and innovative technology solutions that solve real-world problems.

[![GitHub](https://img.shields.io/badge/GitHub-Rohan_Bhowmik-181717?style=for-the-badge&logo=github)](https://github.com/rohanbhowm25308)

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Rohan_Bhowmik-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/rohan-bhowmik-b014473a1)

[![Instagram](https://img.shields.io/badge/Instagram-Rohan_Bhowmik-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/rohan_._.bhowmik.84?jplx=MWx3dWM5dHl1dWZsbQ==)

</div>

---

## ⭐ Support the Project

If you find Inventra AI interesting or useful:

- Star this repository.
- Explore the live application.
- Share feedback and suggestions.
- Contribute ideas for future improvements.

---

<div align="center">

## ◈ INVENTRA AI

### Intelligence Beyond Inventory

**Developed by Rohan Bhowmik**

Built with AI, Python, Flask, Generative AI & Predictive Analytics.

**Turning Data into Intelligence. Intelligence into Impact.**

[![Live Website](https://img.shields.io/badge/EXPLORE-INVENTRA_AI-0078FF?style=for-the-badge)](https://inventra-ai-yfad.onrender.com)

© 2026 Inventra AI | Rohan Bhowmik

</div>
