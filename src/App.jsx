import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import API from "./api/api";
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend
);

const [prevPrice, setPrevPrice] = useState(null);
const socket = io("https://stock-backend-7amp.onrender.com");

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("token")
  );

  const [watchlist, setWatchlist] = useState([]);
  const [symbol, setSymbol] = useState("");
  const [prices, setPrices] = useState([]);
  const [labels, setLabels] = useState([]);
  const [stock, setStock] = useState(null);

  // 🔐 Login
  const login = async () => {
    const res = await API.post("/auth/login", {
      email,
      password
    });

    localStorage.setItem("token", res.data.token);
    setWatchlist(res.data.watchlist);
    setSymbol(res.data.watchlist[0]);
    setIsLoggedIn(true);
  };

  // 📥 Load watchlist from DB
  useEffect(() => {
    if (isLoggedIn) {
      API.get("/watchlist").then((res) => {
        setWatchlist(res.data);
        setSymbol(res.data[0]);
      });
    }
  }, [isLoggedIn]);

  // 🔄 Change symbol
  useEffect(() => {
    if (symbol) {
      socket.emit("changeSymbol", symbol);
      setPrices([]);
      setLabels([]);
    }
  }, [symbol]);

  // 📡 Live data
  useEffect(() => {
    socket.on("stockUpdate", (data) => {
      setPrevPrice(stock?.price);
      setStock(data);

      setPrices((p) => [...p.slice(-20), data.price]);
      setLabels((l) => [...l.slice(-20), new Date().toLocaleTimeString()]);
    });

    return () => socket.off("stockUpdate");
  }, []);

  const chartData = {
    labels,
    datasets: [
      {
        label: symbol,
        data: prices,
        borderColor: "#2563eb",
        tension: 0.4
      }
    ]
  };

  // 🔑 LOGIN UI
  if (!isLoggedIn) {
    return (
      <div style={{ padding: 40 }}>
        <h2>Login</h2>
        <input
          placeholder="Email"
          onChange={(e) => setEmail(e.target.value)}
        />
        <br /><br />
        <input
          type="password"
          placeholder="Password"
          onChange={(e) => setPassword(e.target.value)}
        />
        <br /><br />
        <button onClick={login}>Login</button>
      </div>
    );
  }

  const isUp = prevPrice !== null && stock?.price > prevPrice;
  const priceColor = isUp ? "#22c55e" : "#ef4444";
  const arrow = isUp ? "▲" : "▼";

  // 📈 DASHBOARD
  return (
    <div style={{ minHeight: "100vh", display: "flex" }}>
      {/* 🔹 SIDEBAR */}
      <aside
        style={{
          width: "220px",
          background: "rgba(2,6,23,0.9)",
          padding: "20px",
          borderRight: "1px solid #1e293b"
        }}
      >
        <h3 style={{ marginBottom: "16px", color: "#e5e7eb" }}>
          ⭐ Watchlist
        </h3>

        {watchlist.map((s) => (
          <div
            key={s}
            onClick={() => setSymbol(s)}
            style={{
              padding: "10px",
              marginBottom: "8px",
              borderRadius: "8px",
              cursor: "pointer",
              background: s === symbol ? "#1e293b" : "transparent",
              color: "#e5e7eb"
            }}
          >
            {s}
          </div>
        ))}
       </aside>

      {/* 🔹 MAIN CONTENT */}
      <main style={{ flex: 1, padding: "40px" }}>
        <div className="panel">
          <h1 style={{ fontSize: "28px", marginBottom: "20px" }}>
            📈 Stock Dashboard
          </h1>

          {stock && (
            <>
              <p style={{ fontSize: "22px", marginBottom: "20px" }}>
                Price: <strong>${stock.price}</strong>
              </p>

              <div className="panel">
                <Line data={chartData} />
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
