# Travel Portal 🌍

A sophisticated, fully automated microservices ecosystem designed to manage trips, visited locations, and aviation history. This project is built to eliminate manual overhead while pushing the boundaries of cloud-native engineering.

## 📖 The Evolution & Philosophy

This project is the culmination of a long journey that started with a simple need to visualize my travels.

* **The WordPress Era:** It began on a standard **shared webhosting**. I spent over a year trying to force WordPress into this role, but it just sucked. It was bloated, inflexible, and required endless manual input. 
* **The Hybrid Era:** After scrapping WordPress, the first version of this project still lived on **shared hosting**. It was a "distributed-lite" setup using external cloud providers for **RabbitMQ** and **Redis**, with data stored in a shared **MySQL** instance. It worked, but it was fragmented and limited.
* **The Single-Node Kubernetes Era:** To have everything under one roof and fully under my control, I migrated the entire stack into my own **VPS running a Kubernetes cluster**. The frontend had previously been a client-rendered SPA due to shared-hosting constraints, and moving to Kubernetes opened the door to migrating it to React Router v7 SSR.
* **The Multi-Node Kubernetes Era:** As the ecosystem grew, the resource limits of a single budget-friendly VPS became a bottleneck. Instead of paying for expensive cloud scale-ups, I expanded the cluster into a **hybrid multi-node topology**. Using a **Tailscale VPN mesh**, I linked the cloud instance with an **energy-efficient, local mini-PC node**. This allowed me to offload memory-hungry workloads to dedicated local hardware while keeping the idle power footprint at an absolute minimum.

As a developer, I believe in automation. I'm too lazy to write everything manually, so I built a **"self-writing" portal** - a platform where I don't spend time filling out forms. Instead, the portal acts as a **high-end UI and API layer** that orchestrates data from my existing digital footprint.

I’ve always wanted a map of all the places I’ve visited, but as a child of the digital age, a paper map on the wall wasn't enough. I wanted it live, interactive, and accessible on the web.

🚀 **Live Version:** [https://lriedel.cz](https://lriedel.cz)

---

## ⚙️ Automated Workflow: How it works

The Travel Portal is "data-driven" in its purest form, leveraging an array of APIs to eliminate manual data entry and provide rich context:

* **The Single Source of Truth:** My **Google Calendar** serves as the primary data carrier. A trip scheduled in the calendar automatically triggers the creation of a new entry.
* **Geospatial Processing:** The system takes location strings from calendar events and uses **Geocoding APIs** to resolve them into precise coordinates for the map engine.
* **Aviation Logbook:** As an **aviation enthusiast**, I track every flight. The system automatically fetches data from **Flightradar24 APIs** to log flight history (routes, aircraft types, mileage) without me lifting a finger.
* **Environmental Context:** For every trip, the system pulls historical and real-time data, such as **weather forecasts** and local time zones, to create a complete record of the experience.
* **Interactive Mapping:** Using the **Google Maps JavaScript API**, the portal renders dynamic markers filterable by **years** or **geographical regions**.
* **Agentic AI:** The portal goes beyond one-shot prompting - Gemini operates as a **context-aware assistant** that pulls live data from the backend to ground its responses in real personal travel history.
* **Semantic Search:** Powered by vector embeddings, the portal understands meaning rather than keywords. Searching for, e.g., *"white sand beach"*, surfaces every place and photo where a white sand beach was captured even without an exact match in the metadata.
* **Smart Media Handling:** Since Google Photos API calls are "expensive" (quotas/latency), the system implements a caching layer. Selected photos are cached in a local **S3 storage (MinIO)** within the cluster for instant loading.
* **Real-time Notifications**: The system stays proactive. Through integration with **Firebase Cloud Messaging (FCM)**, the portal sends instant push notifications to the mobile device regarding flight updates, successful data synchronizations, or AI processing completions.

---

## 🏗 System Architecture

The system is decoupled into specialized services, utilizing **RabbitMQ** for asynchronous communication and a centralized **Identity and Access Management (IAM)** layer.

### 🔐 Security & Identity
* **Iam (PHP / Keycloak Wrapper):** A dedicated REST API service acting as a security gateway. It interfaces with **Keycloak** for robust authentication.
* **Role-Based Access Control (RBAC)**: Access management is handled through a fine-grained RBAC system. Permissions are defined as specific resource-action pairs, providing consistent authorization across all services.
* **Token-Based Auth:** Every microservice in the cluster must communicate with the **Iam** service to obtain a valid **Bearer Token**. This ensures that the internal communication follows a strict "Security-First" approach.
* **Zero Trust & Service Identities:** Every service has its own Keycloak client, and each request is authenticated and authorized rather than trusted implicitly based on its origin. Receiving services allow-list calling clients, while user-scoped service-to-service calls use token exchange to preserve the authenticated user identity. User roles and permissions are checked separately.

### 🧱 Specialized Services
* **Portal (React Router v7):** A server-rendered PWA serving as the main interface. The Node.js SSR server renders the initial route, loads page data through route loaders, and serves the hydrated client application. Browser-only features such as maps and **FCM** notifications remain client-only. Authentication uses HTTP-only session cookies backed by Redis.
* **Core (PHP / REST API):** The central brain. Since PHP is single-threaded, Core includes a **dedicated background worker** that consumes **RabbitMQ** tasks to handle complex API integrations without blocking the API response. **Maintained in PHP for historical reasons** (originally built for shared hosting), it has since been modernized into a cloud-native service.
* **Cortex (Python / REST API):** The AI heart of the system. A **high-performance REST API** responsible for transforming raw data into **high-dimensional vectors (embeddings)** for semantic search, and serving as the **agentic AI orchestrator**, managing the Gemini function-calling loop, tool registry, and persistent conversation history.
* **Agent (Java / RabbitMQ Client):** A worker for heavy lifting, such as high-volume image processing, metadata extraction, and massive data synchronization.
* **BridgeX (Android / Native):** A native gateway providing access to **GPS tracking** for precise location history and **Health Connect** integration. It also serves as a specialized container that renders the **Portal via an optimized WebView**. This allows for a seamless mobile experience while acting as a **native FCM consumer** for low-latency system alerts.
* **Internationalization (i18n):** The portal supports multiple languages. It is a basic level of support with its quirks - the UI is localized, and stored texts such as place names are machine-translated on read, so some translations may be inaccurate.

### 🤖 Agentic AI
The portal includes a conversational AI layer built on **Gemini's function calling** capabilities. Rather than receiving a static data snapshot, Gemini can **actively request context from the backend** mid-conversation - querying trips, looking up visited locations, and reading notes - before composing a response.

This enables natural interactions such as:
* *"Plan my next trip to Italy based on places I haven't visited yet, taking into account preferences from previous trips"*
* *"Summarize everything I noted during my last trip to Japan"*
* *"When I'm back from Las Vegas, remind me every day to buy a flight ticket to Dubai until I do"*

The agentic layer is orchestrated by **Cortex**, which manages the tool registry, persistent behavioral instructions (skills), and multi-turn conversation history. New tools and skills are added incrementally as the portal grows.

### 📉 Storage & Caching Strategy
* **MinIO (S3):** High-speed media caching to bypass Google Photos API limitations.
* **Redis:** Used for Portal server-side sessions and other data with a specific **TTL (Time To Live)**. The browser stores only an HTTP-only session identifier, access and refresh tokens remain in Redis.
* **PostgreSQL:** The robust relational foundation for all structured business data.
* **OpenSearch:** The primary engine for high-performance discovery, decoupling search from the relational database. Beyond full-text search, it acts as a **Vector Database**, enabling **semantic k-NN search** across trips, locations, and photos.

---

## 🛠 DevOps, CI/CD & Reliability

### 🛡️ Resilience & Self-Healing
Every microservice is configured with **Startup, Liveness and Readiness probes**. This ensures that the Kubernetes orchestrator can automatically restart failing containers and direct traffic only to instances that are fully initialized and healthy.

### 🔄 Automated Backups
Data integrity is critical. A scheduled **cronjob** runs periodically to handle automated backups:
1.  **PostgreSQL** database is dumped.
2.  **Google Calendar** data is exported.
3.  The resulting backups are automatically uploaded to a secure **Google Drive** folder.

### 📊 Monitoring & Observability
* **Grafana:** Centralized dashboard for tracking system logs and health, with request tracing across all services through a shared transaction identifier per a user request.
* **OpenLineage:** To ensure data integrity across this distributed ecosystem, the system implements **OpenLineage**. A dedicated producer captures lineage events (metadata about data transformations and movements) and sends them to a central server. This allows for:
    * **Visualizing Data Flow:** Tracking how a Google Calendar event transforms into a rich AI-narrative.
    * **Impact Analysis:** Understanding how a schema change in one service affects downstream search indexes or mapping data.
* **GitHub Actions:** Full CI/CD pipeline. Every commit builds and deploys via **Helm charts** into the **Kubernetes (K8s) cluster**, including an automated build of the **BridgeX** Android app which is pushed to **Firebase App Distribution** for instant mobile installation.

---

## 📉 Cost Optimization
Operating this many services on a **small, budget-friendly cluster** is an engineering challenge:
* **Resource Tuning:** Strict CPU and Memory limits ensure maximum density without performance degradation.
* **Idle Efficiency:** Lightweight base images and optimized scheduling keep the cloud bill at a minimum. The system only consumes significant power when there is an actual workload in the queue.

---

## ❓ Final Thoughts: The "Why?"

**"Do I really need a microservices architecture, a message broker, and an AI engine just to track my trips?"**

The answer is: **Absolutely not.** A simple spreadsheet or a basic monolithic app would do the job.

**"So why build it this way?"**

Because this project is a testament to engineering for the sake of learning. It’s an over-engineered playground designed to master **K8s, RMQ, Keycloak, and GenAI** in a real-world environment. It’s about solving the problem of "digital laziness" with the most complex and professional tools available.

*(And yes — the entire microservices architecture and core foundation were **proudly designed and implemented before the AI era**. While modern AI tools are now used for bug fixes and minor features, the system's backbone was entirely hand-crafted.)*
