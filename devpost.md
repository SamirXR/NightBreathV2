## 🌍 Inspiration
> *"2024 was the hottest year on record... the delicate balance we have on Earth is at risk."*

While working on climate adaptation, we realized a critical gap: municipalities and citizens often have access to raw climate data, but lack the contextual tools to translate that data into **practical, equitable action**. We were inspired by the concept of *Two-Eyed Seeing*—the need to merge rigorous academic/scientific data with community-focused, systemic understanding. We built **NightBreath** to bridge the gap between abstract climate metrics and hyper-local, actionable resilience planning.

## 🚀 What it does
NightBreath is an interactive, AI-powered climate adaptation and decision-support platform. It acts as a vulnerability atlas and tactical toolkit for community planners and citizens. InNightBreathstead of just showing data, NightBreath generates action.

### 📊 Competitive Advantage
| Feature | Traditional Climate Dashboards | 🌬️ NightBreath (Our Solution) |
| :--- | :--- | :--- |
| **Primary Goal** | Displaying raw, overwhelming data | **Action-oriented**, hyper-local insights |
| **Equity Lens** | General maps, ignoring demographics | **Hardcoded Equity & Justice** tracking |
| **Knowledge Base** | Standard scientific datasets only | Built for **Two-Eyed Seeing** validation |
| **Implementation** | Leaves the user asking "What now?" | Generates **Implementable Action Plans** |
| **Systems Thinking**| Treats isolated data points separately | Highlights **Systemic Trade-offs & Risks** |

## 📡 Data Sources & Architecture
To ensure our solution is grounded in empirical reality, we integrate multiple robust data vectors:
* **NASA EONET (Earth Observatory Natural Event Tracker):** For live, geospatial extreme weather event tracking.
* **Environmental & Meteorological Data:** Rendering real-time heat indexes and wind vector mapping.
* **Local Municipal Boundaries:** Currently piloting with a 16.5km target radius over the Toronto metropolitan area for hyper-local accuracy.
* **AI-Driven Synthesis Endpoints:** Translating raw API JSON feeds into human-readable mitigation strategies in real-time.

## 🛠️ How we built it
NightBreath was built with a modern, high-performance web stack to ensure it is production-ready:
* **Frontend:** Next.js (React), engineered with Tailwind CSS for a highly responsive, accessible, and low-latency user interface.
* **Geospatial Visualization:** Integrated Leaflet for dynamic mapping. We used custom trigonometry and CSS transform matrices to accurately calculate and render wind vector trajectories based on compass bearings. 
  * *For the math nerds:* We mapped true-north compass degrees to CSS rotational space using: 
  $$ \theta_{css} = (\theta_{compass} - 90^\circ) \pmod{360^\circ} $$
* **Architecture:** Designed with a modular component structure (`home-experience`, `map-experience`, `toolkit-experience`) to cleanly separate data ingestion from UI presentation.

## 🎯 Alignment with the 4 Hackathon Lenses
We didn't just build an app; we built a system inherently designed around the **Climate Change-Makers 2026 Rubric**:
1. **Equity & Justice:** Identifying vulnerabilities at the neighborhood level, ensuring marginalized communities aren't left behind in adaptation planning.
2. **Practical:** Delivering actual pilot milestones. No pipe dreams—just executable strategy.
3. **Two-Eyed Seeing:** A dedicated "Evidence Governance" architecture built to cross-reference academic data with local indigenous/community observations.
4. **Systems Approach:** Featuring a "Trade-off Watchlist" so that users know how a local adaptation might unintentionally impact surrounding ecosystems.

## ⏱️ Implementation ETA & Pilot Timeline
To prove the **Practical Lens** of our solution, we have a strict 90-day deployment ETA:
* **Days 1–30 (Infrastructure):** Finalize API hooks for local sensors, establish open-source repositories for community auditing.
* **Days 31–60 (Community Integration):** Launch the Toronto beta overlay. Conduct user experience sessions with designated community stakeholders to perform equity checks.
* **Days 61–90 (Two-Eyed Validation):** Synthesize grassroots feedback with our climate models. Publish the first integrated insights report.

## 🚧 Challenges we ran into
Building a stable, judge-ready platform in 48 hours is notoriously difficult. Our biggest technical hurdle was **geospatial data mathematical rendering**—specifically, writing the trigonometric logic to translate raw wind direction degrees into accurate, high-contrast SVG vector arrows mapped dynamically on a React Leaflet canvas. 

From a product perspective, our challenge was **UX restraint**. It is easy to overwhelm users with climate data. We had to relentlessly strip away unnecessary UI elements to ensure the *Systems Approach* and *Equity* metrics remained front-and-center.

## 🏆 Accomplishments that we're proud of
* **Production-Ready UI:** We didn't build a mockup; we built a functional, cleanly architected Next.js web application with 100% clean linting and zero compile errors.
* **Action-Oriented Design:** We successfully moved beyond a "dashboard demo" into a "deployment-ready solution".
* **Visualizing the Invisible:** Successfully mapping complex, layered climate signals (heat + wind) into a visually digestible format that anyone can understand.

## 🧠 What we learned
We learned that **adaptation is intersectional**. You cannot look at a heat map without also looking at the systemic inequalities of the neighborhoods underneath it. The process of building this app reinforced how crucial the *Equity and Justice Lens* is when designing climate technology—a tool is only as good as the community it protects.

## 🌅 What's next for 
1. **Pilot Deployment:** Executing our 90-day pilot framework in the Toronto target zone to gather real-world community feedback.
2. **Data Expansion:** Integrating live API feeds for hyper-local localized air quality and flood risk sensors.
3. **Open Access Governance:** Expanding our platform to allow open-source contribution and peer-reviewed ecosystem validation to deeply ingrain our *Two-Eyed Seeing* approach.