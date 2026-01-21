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

  // 📈 DASHBOARD
  return (
    <div style={{ padding: 30 }}>
      <h1>📈 Stock Dashboard</h1>

      <select
        value={symbol}
        onChange={(e) => setSymbol(e.target.value)}
      >
        {watchlist.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>

      {stock && (
        <>
          <p>Price: ${stock.price}</p>
          <Line data={chartData} />
        </>
      )}
    </div>
  );
}

export default App;
