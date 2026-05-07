import { useEffect, useState, useRef } from "react";
import io from "socket.io-client";

const NOTIFICATION_SOUND_URL = "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3";
const socket = io.connect("http://localhost:3001");

function App() {
  const [username, setUsername] = useState(""); // For the input field
  const [currentUser, setCurrentUser] = useState(null); // The logged-in user
  const [onlineUsers, setOnlineUsers] = useState([]); // List from MongoDB/Socket
  const [notifications, setNotifications] = useState([]);

  const audioRef = useRef(new Audio(NOTIFICATION_SOUND_URL));

  useEffect(() => {
    // 1. Listen for the updated list of online users
    socket.on("update_user_list", (users) => {
      setOnlineUsers(users);
    });

    // 2. Listen for incoming notifications
    socket.on("get_notification", (data) => {
      setNotifications((prev) => [data.message, ...prev]);
      playNotifySound();
    });

    return () => {
      socket.off("update_user_list");
      socket.off("get_notification");
    };
  }, []);

  const playNotifySound = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => console.log("Interacted needed for audio"));
    }
  };

  const handleLogin = () => {
    if (username.trim()) {
      setCurrentUser(username);
      socket.emit("login", username); // Tells server to save to MongoDB and broadcast
    }
  };

  const notifyUser = (receiverSocketId) => {
    socket.emit("send_private_msg", {
      senderName: currentUser,
      receiverSocketId,
    });
  };

  return (
    <div style={{ padding: "20px", fontFamily: "sans-serif" }}>
      {!currentUser ? (
        <div style={{ textAlign: "center", marginTop: "50px" }}>
          <h2>Enter your name to join</h2>
          <input 
            value={username} 
            onChange={(e) => setUsername(e.target.value)} 
            placeholder="Your name..."
            style={{ padding: "10px", marginRight: "10px" }}
          />
          <button onClick={handleLogin} style={{ padding: "10px 20px" }}>Login</button>
        </div>
      ) : (
        <div className="app-container">
          <h3>Welcome, {currentUser}</h3>
          <div style={{ display: "flex", gap: "50px" }}>
            
            {/* User List Section */}
            <div className="user-list">
              <h4>Online Users</h4>
              {onlineUsers.filter(u => u.username !== currentUser).length === 0 ? (
                <p>No one else is online.</p>
              ) : (
                onlineUsers
                  .filter(u => u.username !== currentUser)
                  .map((user) => (
                    <div key={user.socketId} style={{ marginBottom: "10px", border: "1px solid #ccc", padding: "10px" }}>
                      <span>{user.username}</span>
                      <button 
                        onClick={() => notifyUser(user.socketId)}
                        style={{ marginLeft: "10px" }}
                      >
                        Inform
                      </button>
                    </div>
                  ))
              )}
            </div>

            {/* Notifications Section */}
            <div className="notifications">
              <h4>Notifications</h4>
              <div style={{ borderLeft: "2px solid #eee", paddingLeft: "20px" }}>
                {notifications.map((n, i) => (
                  <p key={i} style={{ color: "green", fontWeight: "bold" }}>{n}</p>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

export default App;