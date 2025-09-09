// NavigationPage.jsx
import React, { useState } from "react";
import Stepper from "../pages/Stepper";
import MapComponent from "../components/MapComponents"; // Mapbox component
import axios from "axios";

export default function NavigationPage() {
  const steps = ["Input", "Compare Routes", "Confirm"];
  const [step, setStep] = useState(0);

  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [mode, setMode] = useState("driving");

  const [routes, setRoutes] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [shortestRoute, setShortestRoute] = useState(null);
  const [sortBy, setSortBy] = useState("distance"); // distance, duration, emission

  // Mock data for testing when backend is not available
  const getMockRoutes = () => {
    const baseDistance = Math.random() * 50 + 10; // 10-60 km
    return [
      {
        distance: baseDistance * 1000, // Convert to meters
        duration: (baseDistance * 1.5) * 60, // Convert to seconds
        emission: baseDistance * 0.12, // kg CO2 per km
        ecoScore: Math.floor(Math.random() * 30) + 70, // 70-100
        mode: mode
      },
      {
        distance: (baseDistance + Math.random() * 10) * 1000,
        duration: (baseDistance * 1.8) * 60,
        emission: (baseDistance + 5) * 0.15,
        ecoScore: Math.floor(Math.random() * 25) + 60,
        mode: mode
      },
      {
        distance: (baseDistance + Math.random() * 15) * 1000,
        duration: (baseDistance * 2.2) * 60,
        emission: (baseDistance + 8) * 0.18,
        ecoScore: Math.floor(Math.random() * 20) + 50,
        mode: mode
      }
    ];
  };

  const fetchRoutes = async () => {
    if (!origin || !destination) return alert("Enter origin and destination");
    setLoading(true);
    try {
      console.log("Fetching routes with params:", { origin, destination, mode });
      
      const res = await axios.get(`http://localhost:5000/api/routes`, {
        params: { origin, destination, mode },
        timeout: 10000 // 10 second timeout
      });
      
      console.log("API Response:", res.data);
      
      const fetchedRoutes = res.data.routes || res.data || [];
      
      if (!Array.isArray(fetchedRoutes)) {
        throw new Error("Invalid response format from API");
      }
      
      if (fetchedRoutes.length === 0) {
        alert("No routes found for the given origin and destination");
        setLoading(false);
        return;
      }
      
      // Sort routes by distance to find shortest
      const sortedRoutes = [...fetchedRoutes].sort((a, b) => a.distance - b.distance);
      setRoutes(sortedRoutes);
      setShortestRoute(sortedRoutes[0] || null);
      setStep(1);
    } catch (err) {
      console.error("Error fetching routes:", err);
      
      // If backend is not available, use mock data for demo
      if (err.code === 'ECONNREFUSED' || err.code === 'ECONNABORTED' || err.request) {
        console.log("Backend not available, using mock data for demo");
        const mockRoutes = getMockRoutes();
        const sortedRoutes = [...mockRoutes].sort((a, b) => a.distance - b.distance);
        setRoutes(sortedRoutes);
        setShortestRoute(sortedRoutes[0] || null);
        setStep(1);
        alert("Backend not available. Showing demo routes for testing purposes.");
        setLoading(false);
        return;
      }
      
      let errorMessage = "Error fetching routes";
      
      if (err.response) {
        errorMessage = `Server error: ${err.response.status} - ${err.response.data?.message || err.response.statusText}`;
      }
      
      alert(errorMessage);
    } finally { 
      setLoading(false); 
    }
  };

  const sortRoutes = (sortType) => {
    setSortBy(sortType);
    const sorted = [...routes].sort((a, b) => {
      switch (sortType) {
        case "distance":
          return a.distance - b.distance;
        case "duration":
          return a.duration - b.duration;
        case "emission":
          return a.emission - b.emission;
        default:
          return 0;
      }
    });
    setRoutes(sorted);
  };

  const confirmRoute = async () => {
    // optionally call backend to save trip for user (protected)
    if (!selected) return alert("Select a route first");
    try {
      const token = localStorage.getItem("token");
      await axios.post("http://localhost:5000/api/trips/save", {
        origin, destination, mode, selected
      }, { headers: { Authorization: `Bearer ${token}` }});
      setStep(2);
    } catch (err) {
      console.error(err);
      alert("Could not save trip (maybe not logged in). You can still demo selection.");
      setStep(2); // allow demo even if save fails
    }
  };

  return (
    <div className="page-container">
      <h2>GreenRoute — Navigation Wizard</h2>
      <Stepper steps={steps} current={step} />

      {step === 0 && (
        <div>
          <label>Origin</label>
          <input value={origin} onChange={e => setOrigin(e.target.value)} placeholder="e.g. Mumbai" />
          <label>Destination</label>
          <input value={destination} onChange={e => setDestination(e.target.value)} placeholder="e.g. Pune" />
          <label>Mode</label>
          <select value={mode} onChange={e => setMode(e.target.value)}>
            <option value="driving">Car</option>
            <option value="transit">Transit</option>
            <option value="bicycling">Bicycle</option>
            <option value="walking">Walking</option>
          </select>
          <div style={{ marginTop: 12, display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <button onClick={fetchRoutes} disabled={loading}>
              {loading ? "Loading..." : "Find Routes"}
            </button>
            <button 
              onClick={() => {
                const mockRoutes = getMockRoutes();
                const sortedRoutes = [...mockRoutes].sort((a, b) => a.distance - b.distance);
                setRoutes(sortedRoutes);
                setShortestRoute(sortedRoutes[0] || null);
                setStep(1);
              }}
              style={{
                background: "linear-gradient(135deg, #f39c12 0%, #e67e22 100%)",
                color: "white",
                border: "none",
                padding: "1rem 2rem",
                borderRadius: "12px",
                cursor: "pointer",
                fontWeight: "600"
              }}
            >
              Demo with Sample Data
            </button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div>
          <h3>Compare Routes</h3>
          
          {shortestRoute && (
            <div style={{ 
              background: "linear-gradient(135deg, #27ae60 0%, #2ecc71 100%)", 
              color: "white", 
              padding: "1rem", 
              borderRadius: "12px", 
              marginBottom: "1rem",
              textAlign: "center"
            }}>
              <h4>🏆 Shortest Distance Route</h4>
              <p><strong>{(shortestRoute.distance/1000).toFixed(2)} km</strong> • {Math.round(shortestRoute.duration/60)} mins • {shortestRoute.emission.toFixed(3)} kg CO₂</p>
            </div>
          )}

          <div style={{ marginBottom: "1rem", display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
            <label>Sort by:</label>
            <button 
              onClick={() => sortRoutes("distance")} 
              style={{ 
                background: sortBy === "distance" ? "#27ae60" : "#ecf0f1", 
                color: sortBy === "distance" ? "white" : "#2c3e50",
                padding: "0.5rem 1rem",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer"
              }}
            >
              Distance
            </button>
            <button 
              onClick={() => sortRoutes("duration")} 
              style={{ 
                background: sortBy === "duration" ? "#27ae60" : "#ecf0f1", 
                color: sortBy === "duration" ? "white" : "#2c3e50",
                padding: "0.5rem 1rem",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer"
              }}
            >
              Duration
            </button>
            <button 
              onClick={() => sortRoutes("emission")} 
              style={{ 
                background: sortBy === "emission" ? "#27ae60" : "#ecf0f1", 
                color: sortBy === "emission" ? "white" : "#2c3e50",
                padding: "0.5rem 1rem",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer"
              }}
            >
              Emissions
            </button>
          </div>

          {routes.length === 0 && <p>No routes found</p>}
          <ul>
            {routes.map((r, idx) => {
              const isShortest = r === shortestRoute;
              const isSelected = selected === r;
              return (
                <li key={idx} style={{ 
                  border: isShortest ? "2px solid #27ae60" : isSelected ? "2px solid #3498db" : "1px solid #eee", 
                  padding: "1rem", 
                  marginBottom: "1rem",
                  borderRadius: "12px",
                  background: isShortest ? "#f8fff8" : isSelected ? "#f0f8ff" : "#fafbfc",
                  position: "relative"
                }}>
                  {isShortest && (
                    <div style={{
                      position: "absolute",
                      top: "-8px",
                      right: "1rem",
                      background: "#27ae60",
                      color: "white",
                      padding: "0.25rem 0.75rem",
                      borderRadius: "12px",
                      fontSize: "0.8rem",
                      fontWeight: "bold"
                    }}>
                      SHORTEST
                    </div>
                  )}
                  <div><strong>Route {idx+1}</strong> — Distance: <strong>{(r.distance/1000).toFixed(2)} km</strong>, Duration: {Math.round(r.duration/60)} mins</div>
                  <div>Emissions: {r.emission.toFixed(3)} kg CO₂ — EcoScore: {r.ecoScore}</div>
                  {isShortest && (
                    <div style={{ color: "#27ae60", fontWeight: "bold", marginTop: "0.5rem" }}>
                      ⭐ This is the shortest distance route!
                    </div>
                  )}
                  <div style={{ marginTop: "1rem" }}>
                    <button 
                      onClick={() => setSelected(r)}
                      style={{
                        background: isSelected ? "#3498db" : "#27ae60",
                        color: "white",
                        border: "none",
                        padding: "0.5rem 1rem",
                        borderRadius: "8px",
                        cursor: "pointer",
                        marginRight: "0.5rem"
                      }}
                    >
                      {isSelected ? "Selected" : "Select"}
                    </button>
                    <button onClick={() => {
                      setSelected(r);
                      window.scrollTo({ top: 800, behavior: "smooth" });
                    }} style={{
                      background: "transparent",
                      color: "#27ae60",
                      border: "1px solid #27ae60",
                      padding: "0.5rem 1rem",
                      borderRadius: "8px",
                      cursor: "pointer"
                    }}>View on Map</button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div style={{ marginTop: 12 }}>
            <button onClick={() => setStep(0)}>Back</button>
            <button onClick={() => {
              if (!selected) return alert("Select a route to continue");
              confirmRoute();
            }}>Confirm & Save</button>
          </div>

          <div style={{ marginTop: 24 }}>
            <h4>Map</h4>
            <MapComponent origin={origin} destination={destination} />
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <h3>Route Confirmed! 🎉</h3>
          {selected ? (
            <>
              <div style={{ 
                background: selected === shortestRoute ? "linear-gradient(135deg, #27ae60 0%, #2ecc71 100%)" : "#f8f9fa",
                color: selected === shortestRoute ? "white" : "#2c3e50",
                padding: "1.5rem", 
                borderRadius: "12px", 
                marginBottom: "1rem",
                textAlign: "center"
              }}>
                {selected === shortestRoute ? (
                  <h4>🏆 You selected the SHORTEST DISTANCE route!</h4>
                ) : (
                  <h4>Route Selected</h4>
                )}
                <p><strong>Distance: {(selected.distance/1000).toFixed(2)} km</strong></p>
                <p>Duration: {Math.round(selected.duration/60)} minutes</p>
                <p>Estimated Emissions: {selected.emission.toFixed(3)} kg CO₂</p>
                <p>EcoScore: {selected.ecoScore}</p>
              </div>

              {selected !== shortestRoute && shortestRoute && (
                <div style={{ 
                  background: "#fff3cd", 
                  border: "1px solid #ffeaa7", 
                  padding: "1rem", 
                  borderRadius: "8px", 
                  marginBottom: "1rem" 
                }}>
                  <p><strong>💡 Shortest Distance Available:</strong> {(shortestRoute.distance/1000).toFixed(2)} km</p>
                  <p>You could save <strong>{((selected.distance - shortestRoute.distance)/1000).toFixed(2)} km</strong> by choosing the shortest route!</p>
                </div>
              )}

              <p style={{ color: "#28a745", textAlign: "center" }}>
                🌱 You saved { ( (routes[0]?.emission || selected.emission) - selected.emission ).toFixed(3) } kg CO₂ vs default route
              </p>
            </>
          ) : <p>No route detail available.</p>}
          <div style={{ marginTop: "1.5rem", display: "flex", gap: "1rem", justifyContent: "center" }}>
            <button onClick={() => { setStep(0); setRoutes([]); setSelected(null); setShortestRoute(null); }}>New Search</button>
            <button onClick={() => { window.location.href = "/profile"; }}>Go to Profile</button>
          </div>
        </div>
      )}
    </div>
  );
}
